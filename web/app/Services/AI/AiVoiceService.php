<?php

namespace App\Services\AI;

use App\Actions\Clips\ResolveClipUrls;
use App\Billing\Entitlements;
use App\Models\Asset;
use App\Models\Clip;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\Media\FFmpegService;
use App\Services\QuotaService;
use App\Services\Storage\StorageService;
use Exception;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;
use Throwable;

/**
 * Human-like Text-to-Speech (TTS), Voice Design, and Voiceover Mixing Service.
 *
 * Uses Gemini 3.8 Flash TTS (gemini-3.8-flash-tts) via the Interactions API with
 * turn-level speech_metadata.style and inline human vocal tags (<breath>, <chuckle>,
 * <sigh>, <short pause>, etc.), plus studio condenser mic warmth and sidechain ducking.
 *
 * Docs: https://ai.google.dev/gemini-api/docs/speech-generation
 * Docs: https://ai.google.dev/gemini-api/docs/voice-design
 */
class AiVoiceService
{
    public const VOICES = [
        [
            'id' => 'Kore',
            'name' => 'Maya · Warm Creator',
            'voice' => 'Kore',
            'gender' => 'female',
            'language_code' => 'en-US',
            'badge' => 'Most Popular',
            'description' => 'Natural, conversational creator voice with warm studio presence and subtle breath cadence.',
            'macos_voice' => 'Samantha',
            'openai_voice' => 'nova',
        ],
        [
            'id' => 'Puck',
            'name' => 'Liam · Upbeat Storyteller',
            'voice' => 'Puck',
            'gender' => 'male',
            'language_code' => 'en-US',
            'badge' => 'Viral Hooks',
            'description' => 'Energetic, charismatic storyteller built for high-retention 3-second hooks and commentary.',
            'macos_voice' => 'Alex',
            'openai_voice' => 'echo',
        ],
        [
            'id' => 'Charon',
            'name' => 'Marcus · Deep Documentary',
            'voice' => 'Charon',
            'gender' => 'male',
            'language_code' => 'en-US',
            'badge' => 'Cinematic',
            'description' => 'Rich, grounded baritone with calm authority for breakdowns, essays, and faith clips.',
            'macos_voice' => 'Daniel',
            'openai_voice' => 'onyx',
        ],
        [
            'id' => 'Aoede',
            'name' => 'Zara · Podcast Host',
            'voice' => 'Aoede',
            'gender' => 'female',
            'language_code' => 'en-GB',
            'badge' => 'Expressive',
            'description' => 'Witty, late-night podcast cadence with natural inflection and expressive reactions.',
            'macos_voice' => 'Karen',
            'openai_voice' => 'shimmer',
        ],
        [
            'id' => 'Fenrir',
            'name' => 'Devon · Hype Reactor',
            'voice' => 'Fenrir',
            'gender' => 'male',
            'language_code' => 'en-US',
            'badge' => 'Reactions',
            'description' => 'Punchy, animated reaction energy that cuts through sports, gaming, and wild moments.',
            'macos_voice' => 'Fred',
            'openai_voice' => 'fable',
        ],
        [
            'id' => 'Leda',
            'name' => 'Elena · Intimate Explainer',
            'voice' => 'Leda',
            'gender' => 'female',
            'language_code' => 'en-US',
            'badge' => 'Close-Mic',
            'description' => 'Soft, close-mic condenser tone ideal for tutorials, educational reels, and thoughtful takes.',
            'macos_voice' => 'Moira',
            'openai_voice' => 'alloy',
        ],
    ];

    public const STYLES = [
        'conversational' => [
            'id' => 'conversational',
            'label' => 'Natural Creator (Conversational)',
            'prompt' => 'warm, relaxed, close-mic conversational creator speaking naturally to a friend with subtle breathing and varied pacing',
        ],
        'dramatic_hook' => [
            'id' => 'dramatic_hook',
            'label' => 'Viral Curiosity Hook',
            'prompt' => 'intrigued, leaning into the mic, building suspense with deliberate micro-pauses and strong emphasis on key words',
        ],
        'excited_reaction' => [
            'id' => 'excited_reaction',
            'label' => 'Animated Reaction',
            'prompt' => 'genuinely surprised, expressive, spontaneous creator reacting in real time with dynamic pitch inflection',
        ],
        'storyteller' => [
            'id' => 'storyteller',
            'label' => 'Engaging Storyteller',
            'prompt' => 'expressive narrative pacing, warm tone, drawing the listener in like a top podcast host',
        ],
        'intimate_podcast' => [
            'id' => 'intimate_podcast',
            'label' => 'Late-Night Podcast',
            'prompt' => 'calm, intimate studio condenser mic delivery, thoughtful and grounded with soft exhales',
        ],
        'documentary' => [
            'id' => 'documentary',
            'label' => 'Cinematic Documentary',
            'prompt' => 'measured, authoritative, cinematic narrator with crisp articulation and poised gravitas',
        ],
    ];

    public const VOCAL_TAGS = [
        ['tag' => '<breath>', 'label' => 'Breath', 'hint' => 'Natural inhale before a phrase'],
        ['tag' => '<short pause>', 'label' => 'Short Pause', 'hint' => 'Beat for dramatic timing'],
        ['tag' => '<long pause>', 'label' => 'Long Pause', 'hint' => 'Suspenseful silence'],
        ['tag' => '<chuckle>', 'label' => 'Chuckle', 'hint' => 'Warm, light laugh'],
        ['tag' => '<laugh>', 'label' => 'Laugh', 'hint' => 'Genuine laughter'],
        ['tag' => '<sigh>', 'label' => 'Sigh', 'hint' => 'Relatable exhale/sigh'],
        ['tag' => '<gasp>', 'label' => 'Gasp', 'hint' => 'Shocked intake of breath'],
        ['tag' => '<exhales>', 'label' => 'Exhale', 'hint' => 'Soft studio exhale'],
        ['tag' => '<whispers>', 'label' => 'Whisper', 'hint' => 'Quiet aside to the viewer'],
    ];

    public function __construct(
        protected QuotaService $quotaService,
        protected FFmpegService $ffmpeg,
        protected StorageService $storage
    ) {}

    /**
     * Verify the user has Pro/Premium access and available AI minutes.
     */
    public function ensureProAccess(User $user, float $minutesRequired = 0.5): void
    {
        $isAllowed = Entitlements::for($user)->allows('ai_voiceover')
            || $user->isPremium()
            || $user->isAdmin();

        if (! $isAllowed) {
            throw new Exception('Human AI Voiceover Studio is a SmartSplit Pro feature. Upgrade to Premium to unlock human-like voiceovers, custom voice design, and automatic audio ducking.');
        }

        if (! $this->quotaService->canUseAiMinutes($user, $minutesRequired)) {
            throw new Exception('You have reached your monthly AI minutes limit. Upgrade or wait for your monthly quota reset.');
        }
    }

    /**
     * Return available voices (prebuilt + user custom designed voices), styles, and vocal tags.
     *
     * @return array<string, mixed>
     */
    public function getCatalog(User $user): array
    {
        $customVoices = $this->getUserCustomVoices($user);

        $recentAssets = Asset::where('user_id', $user->id)
            ->where('kind', 'voiceover')
            ->latest()
            ->limit(10)
            ->get()
            ->map(fn (Asset $asset) => [
                'id' => $asset->id,
                'uuid' => $asset->uuid,
                'title' => $asset->title ?: 'AI Voiceover',
                'duration' => $asset->duration,
                'size_bytes' => $asset->size_bytes,
                'audio_url' => $this->storage->getStreamUrl($asset, 180),
                'download_url' => $this->storage->getDownloadUrl($asset, 120, Str::slug($asset->title ?: 'voiceover').'.wav'),
                'created_at' => $asset->created_at?->toIso8601String(),
            ])
            ->values()
            ->all();

        return [
            'is_pro_allowed' => Entitlements::for($user)->allows('ai_voiceover') || $user->isPremium() || $user->isAdmin(),
            'voices' => array_merge($customVoices, self::VOICES),
            'styles' => array_values(self::STYLES),
            'vocal_tags' => self::VOCAL_TAGS,
            'recent_voiceovers' => $recentAssets,
        ];
    }

    /**
     * AI Voice Director: Rewrites stiff written sentences into natural spoken creator delivery
     * with inline human vocalizations (<breath>, <short pause>, <chuckle>, etc.) and CAPS emphasis.
     *
     * @return array{original_text: string, humanized_text: string, style: string, notes: string}
     */
    public function humanizeScript(User $user, string $text, string $style = 'conversational'): array
    {
        $this->ensureProAccess($user, 0.25);

        $cleanText = trim($text);
        if ($cleanText === '') {
            throw new Exception('Please enter a script to humanize.');
        }

        $styleMeta = self::STYLES[$style] ?? self::STYLES['conversational'];
        $geminiKey = config('services.gemini.api_key');
        $openaiKey = config('services.openai.api_key');

        $systemInstruction = 'You are an expert human voice director for viral short-form video creators. '
            .'Rewrite the user\'s script so it sounds like a real human speaking spontaneously into a studio mic, NOT an AI reading an essay. '
            .'Use natural contractions, conversational phrasing, CAPS on 1-3 emphasized words, and insert inline vocal tags ONLY from this set where natural: '
            .'<breath>, <short pause>, <long pause>, <chuckle>, <laugh>, <sigh>, <gasp>, <exhales>, <whispers>. '
            .'Keep the core meaning and length similar. Return ONLY a JSON object with keys: "humanized_text" (string) and "notes" (1 short sentence explaining the vocal adjustments).';

        if (! empty($geminiKey)) {
            try {
                $response = Http::withHeaders([
                    'x-goog-api-key' => $geminiKey,
                ])->timeout(15)->post('https://generativelanguage.googleapis.com/v1beta/interactions', [
                    'model' => 'gemini-3.8-flash',
                    'system_instruction' => $systemInstruction,
                    'input' => "Delivery style: {$styleMeta['label']} ({$styleMeta['prompt']}).\n\nScript to humanize:\n{$cleanText}",
                    'generation_config' => [
                        'response_mime_type' => 'application/json',
                        'temperature' => 0.75,
                    ],
                ]);

                if ($response->successful()) {
                    $outputText = $this->extractInteractionText($response->json());
                    $decoded = $outputText ? json_decode($outputText, true) : null;
                    if (is_array($decoded) && ! empty($decoded['humanized_text'])) {
                        $this->quotaService->recordAiMinutes($user, 0.25);

                        return [
                            'original_text' => $cleanText,
                            'humanized_text' => (string) $decoded['humanized_text'],
                            'style' => $style,
                            'notes' => (string) ($decoded['notes'] ?? 'Added natural breath cues, micro-pauses, and conversational word stress.'),
                        ];
                    }
                }
            } catch (Throwable $e) {
                Log::warning('Gemini humanizeScript fallback triggered: '.$e->getMessage());
            }
        }

        if (! empty($openaiKey)) {
            try {
                $response = Http::withToken($openaiKey)
                    ->timeout(12)
                    ->post('https://api.openai.com/v1/chat/completions', [
                        'model' => 'gpt-4o-mini',
                        'messages' => [
                            ['role' => 'system', 'content' => $systemInstruction],
                            ['role' => 'user', 'content' => "Delivery style: {$styleMeta['label']}.\n\nScript:\n{$cleanText}"],
                        ],
                        'response_format' => ['type' => 'json_object'],
                        'temperature' => 0.75,
                    ]);

                if ($response->successful()) {
                    $decoded = json_decode((string) $response->json('choices.0.message.content'), true);
                    if (is_array($decoded) && ! empty($decoded['humanized_text'])) {
                        $this->quotaService->recordAiMinutes($user, 0.25);

                        return [
                            'original_text' => $cleanText,
                            'humanized_text' => (string) $decoded['humanized_text'],
                            'style' => $style,
                            'notes' => (string) ($decoded['notes'] ?? 'Added natural breath cues, micro-pauses, and conversational word stress.'),
                        ];
                    }
                }
            } catch (Throwable $e) {
                Log::warning('OpenAI humanizeScript fallback triggered: '.$e->getMessage());
            }
        }

        $humanized = $this->heuristicHumanize($cleanText, $style);
        $this->quotaService->recordAiMinutes($user, 0.25);

        return [
            'original_text' => $cleanText,
            'humanized_text' => $humanized,
            'style' => $style,
            'notes' => 'Added natural breathing (<breath>), timing beats (<short pause>), and spoken emphasis.',
        ];
    }

    /**
     * Design a custom persistent voice persona from a natural language description
     * via Gemini 3.8 Flash TTS Voice Design (POST /v1beta/voices).
     *
     * @param  array{display_name: string, gender: string, language_code?: string, prompt: string}  $data
     * @return array<string, mixed>
     */
    public function designVoice(User $user, array $data): array
    {
        $this->ensureProAccess($user, 1.0);

        $displayName = trim($data['display_name']);
        $gender = in_array($data['gender'] ?? 'female', ['female', 'male', 'neutral'], true) ? $data['gender'] : 'female';
        $languageCode = $data['language_code'] ?? 'en-US';
        $prompt = trim($data['prompt']);

        $geminiKey = config('services.gemini.api_key');
        $voiceId = 'voice_custom_'.bin2hex(random_bytes(5));
        $previewAudioUrl = null;

        if (! empty($geminiKey)) {
            try {
                $response = Http::withHeaders([
                    'x-goog-api-key' => $geminiKey,
                ])->timeout(25)->post('https://generativelanguage.googleapis.com/v1beta/voices', [
                    'store' => true,
                    'voice' => [
                        'model' => 'gemini-3.8-flash-tts',
                        'type' => 'prompted',
                        'display_name' => $displayName,
                        'gender' => $gender,
                        'language_code' => $languageCode,
                        'prompted' => [
                            'input' => $prompt,
                        ],
                    ],
                ]);

                if ($response->successful()) {
                    $remoteId = $response->json('id');
                    if (is_string($remoteId) && $remoteId !== '') {
                        $voiceId = $remoteId;
                    }

                    $sampleB64 = $response->json('sample_audio.data');
                    if (is_string($sampleB64) && $sampleB64 !== '') {
                        $tempWav = storage_path('app/temp/voice_preview_'.bin2hex(random_bytes(6)).'.wav');
                        if (! File::isDirectory(dirname($tempWav))) {
                            File::makeDirectory(dirname($tempWav), 0755, true);
                        }
                        file_put_contents($tempWav, base64_decode($sampleB64));
                        $asset = $this->storage->storeLocalFileAsAsset(
                            user: $user,
                            localFilePath: $tempWav,
                            kind: 'voiceover',
                            mime: 'audio/wav',
                            expiresAt: now()->addDays(30),
                            duration: 4.0,
                            title: "Preview: {$displayName}"
                        );
                        @unlink($tempWav);
                        $previewAudioUrl = $this->storage->getStreamUrl($asset, 180);
                    }
                }
            } catch (Throwable $e) {
                Log::warning('Gemini Voice Design fallback triggered: '.$e->getMessage());
            }
        }

        $customVoice = [
            'id' => $voiceId,
            'name' => $displayName.' · Custom Persona',
            'voice' => $voiceId,
            'gender' => $gender,
            'language_code' => $languageCode,
            'badge' => 'Custom Designed',
            'description' => $prompt,
            'is_custom' => true,
            'preview_audio_url' => $previewAudioUrl,
            'macos_voice' => $gender === 'male' ? 'Alex' : 'Samantha',
            'openai_voice' => $gender === 'male' ? 'echo' : 'nova',
        ];

        $existing = $this->getUserCustomVoices($user);
        array_unshift($existing, $customVoice);
        $this->saveUserCustomVoices($user, array_slice($existing, 0, 20));

        $this->quotaService->recordAiMinutes($user, 1.0);

        return $customVoice;
    }

    /**
     * Synthesize human-like speech audio (and optional reaction video take).
     *
     * @param  array{text: string, voice?: string, style?: string, custom_style?: string, humanize?: bool, for_reaction?: bool, title?: string}  $options
     * @return array<string, mixed>
     */
    public function synthesize(User $user, array $options): array
    {
        $rawText = trim((string) ($options['text'] ?? ''));
        if ($rawText === '') {
            throw new Exception('Please provide text to synthesize.');
        }

        $wordCount = max(1, str_word_count(preg_replace('/<[^>]+>/', '', $rawText)));
        $estimatedMinutes = max(0.5, round(($wordCount / 150), 2));
        $this->ensureProAccess($user, $estimatedMinutes);

        $styleKey = (string) ($options['style'] ?? 'conversational');
        $styleMeta = self::STYLES[$styleKey] ?? self::STYLES['conversational'];
        $stylePrompt = ! empty($options['custom_style'])
            ? trim((string) $options['custom_style'])
            : $styleMeta['prompt'];

        $scriptText = ! empty($options['humanize'])
            ? $this->heuristicHumanize($rawText, $styleKey)
            : $rawText;

        $voiceId = (string) ($options['voice'] ?? 'Kore');
        $voiceMeta = $this->resolveVoiceMeta($user, $voiceId);

        $tempDir = storage_path('app/temp');
        if (! File::isDirectory($tempDir)) {
            File::makeDirectory($tempDir, 0755, true);
        }

        $token = bin2hex(random_bytes(6));
        $rawAudioPath = "{$tempDir}/tts_raw_{$token}.wav";
        $warmAudioPath = "{$tempDir}/tts_warm_{$token}.wav";
        $reactionVideoPath = "{$tempDir}/tts_react_{$token}.mp4";

        try {
            $providerUsed = $this->generateRawSpeechFile($scriptText, $voiceMeta, $stylePrompt, $rawAudioPath);

            // Apply studio condenser mic EQ & gentle broadcast compression
            $this->ffmpeg->applyStudioMicWarmth($rawAudioPath, $warmAudioPath);

            $probe = $this->ffmpeg->probe($warmAudioPath);
            $duration = max(1.0, (float) ($probe['duration'] ?? round($wordCount / 2.5, 1)));

            $plan = $user->plan;
            $retentionDays = $plan ? ($plan->clip_retention_days ?? 7) : 7;
            $title = ! empty($options['title'])
                ? (string) $options['title']
                : ('Voiceover · '.$voiceMeta['name']);

            $audioAsset = $this->storage->storeLocalFileAsAsset(
                user: $user,
                localFilePath: $warmAudioPath,
                kind: 'voiceover',
                mime: 'audio/wav',
                expiresAt: now()->addDays($retentionDays),
                duration: $duration,
                title: $title
            );

            $reactionAsset = null;
            $reactionVideoUrl = null;

            if (! empty($options['for_reaction'])) {
                $this->ffmpeg->createVoiceReactionVideo($warmAudioPath, $reactionVideoPath);
                $vProbe = $this->ffmpeg->probe($reactionVideoPath);

                $reactionAsset = $this->storage->storeLocalFileAsAsset(
                    user: $user,
                    localFilePath: $reactionVideoPath,
                    kind: 'recording',
                    mime: 'video/mp4',
                    expiresAt: now()->addDays($retentionDays),
                    duration: (float) ($vProbe['duration'] ?? $duration),
                    width: (int) ($vProbe['width'] ?? 960),
                    height: (int) ($vProbe['height'] ?? 960),
                    title: 'AI Voice Reaction · '.$voiceMeta['name']
                );
                $reactionVideoUrl = $this->storage->getStreamUrl($reactionAsset, 180);
            }

            $this->quotaService->recordAiMinutes($user, $estimatedMinutes);

            return [
                'asset' => $audioAsset,
                'audio_url' => $this->storage->getStreamUrl($audioAsset, 180),
                'download_url' => $this->storage->getDownloadUrl($audioAsset, 120, 'voiceover_'.$audioAsset->id.'.wav'),
                'duration' => $duration,
                'script_text' => $scriptText,
                'voice' => $voiceMeta,
                'style' => $styleKey,
                'provider' => $providerUsed,
                'reaction_recording_asset_id' => $reactionAsset?->id,
                'reaction_video_url' => $reactionVideoUrl,
            ];
        } finally {
            @unlink($rawAudioPath);
            @unlink($warmAudioPath);
            @unlink($reactionVideoPath);
        }
    }

    /**
     * Synthesize (or load existing voiceover asset) and mix it directly into a Clip with audio ducking.
     *
     * @param  array{voiceover_asset_id?: int|null, text?: string|null, voice?: string, style?: string, humanize?: bool, offset_sec?: float, ducking?: bool, voice_volume?: float, original_volume?: float}  $options
     * @return array<string, mixed>
     */
    public function applyToClip(Clip $clip, User $user, array $options): array
    {
        $this->ensureProAccess($user, 0.5);

        $clip->loadMissing(['asset', 'split.sourceAsset']);
        $sourceClipAsset = $clip->asset;
        if (! ($sourceClipAsset instanceof Asset) || ! Storage::disk($sourceClipAsset->disk)->exists($sourceClipAsset->path)) {
            throw new Exception('Clip video file could not be found or has expired.');
        }

        $voiceoverAsset = null;
        $synthesizedMeta = null;

        if (! empty($options['voiceover_asset_id'])) {
            $voiceoverAsset = Asset::where('id', (int) $options['voiceover_asset_id'])
                ->where('user_id', $user->id)
                ->firstOrFail();
        } else {
            $synthesizedMeta = $this->synthesize($user, [
                'text' => (string) ($options['text'] ?? $clip->title ?? ''),
                'voice' => (string) ($options['voice'] ?? 'Kore'),
                'style' => (string) ($options['style'] ?? 'conversational'),
                'humanize' => (bool) ($options['humanize'] ?? false),
                'title' => 'Clip #'.$clip->id.' Voiceover',
            ]);
            $voiceoverAsset = $synthesizedMeta['asset'];
        }

        $tempDir = storage_path('app/temp');
        if (! File::isDirectory($tempDir)) {
            File::makeDirectory($tempDir, 0755, true);
        }

        $token = $clip->id.'_'.bin2hex(random_bytes(5));
        $localVideoPath = "{$tempDir}/clip_vo_in_{$token}.mp4";
        $localAudioPath = "{$tempDir}/clip_vo_audio_{$token}.wav";
        $localOutPath = "{$tempDir}/clip_vo_out_{$token}.mp4";

        try {
            file_put_contents($localVideoPath, Storage::disk($sourceClipAsset->disk)->get($sourceClipAsset->path));
            file_put_contents($localAudioPath, Storage::disk($voiceoverAsset->disk)->get($voiceoverAsset->path));

            $this->ffmpeg->mixVoiceoverIntoVideo(
                sourceVideoPath: $localVideoPath,
                voiceAudioPath: $localAudioPath,
                outputPath: $localOutPath,
                offsetSec: (float) ($options['offset_sec'] ?? 0.0),
                ducking: (bool) ($options['ducking'] ?? true),
                voiceVolume: (float) ($options['voice_volume'] ?? 1.2),
                originalVolume: (float) ($options['original_volume'] ?? 0.85)
            );

            $probe = $this->ffmpeg->probe($localOutPath);
            $newClipAsset = $this->storage->storeLocalFileAsAsset(
                user: $user,
                localFilePath: $localOutPath,
                kind: 'clip',
                mime: 'video/mp4',
                expiresAt: $sourceClipAsset->expires_at ?? now()->addDays(7),
                duration: (float) ($probe['duration'] ?? $sourceClipAsset->duration),
                width: (int) ($probe['width'] ?? $sourceClipAsset->width),
                height: (int) ($probe['height'] ?? $sourceClipAsset->height),
                title: $clip->title
            );

            $clip->update([
                'asset_id' => $newClipAsset->id,
                'render_status' => 'ready',
            ]);

            $clip->refresh()->load(['asset', 'thumbnailAsset']);
            $resolveUrls = app(ResolveClipUrls::class);

            return [
                'clip' => [
                    ...$clip->toArray(),
                    'thumbnail_url' => $resolveUrls->thumbnailUrl($clip),
                    'video_url' => $resolveUrls->videoUrl($clip),
                ],
                'voiceover' => $synthesizedMeta ?? [
                    'asset' => $voiceoverAsset,
                    'audio_url' => $this->storage->getStreamUrl($voiceoverAsset, 180),
                ],
            ];
        } finally {
            @unlink($localVideoPath);
            @unlink($localAudioPath);
            @unlink($localOutPath);
        }
    }

    /**
     * Generate raw speech audio using Gemini 3.8 Flash TTS, OpenAI TTS, or local human-cadence fallback.
     *
     * @param  array<string, mixed>  $voiceMeta
     */
    protected function generateRawSpeechFile(string $scriptText, array $voiceMeta, string $stylePrompt, string $outputPath): string
    {
        $geminiKey = config('services.gemini.api_key');
        $openaiKey = config('services.openai.api_key');

        // 1. Primary: Gemini 3.8 Flash TTS (gemini-3.8-flash-tts) via Interactions API
        if (! empty($geminiKey)) {
            try {
                $geminiVoice = (string) ($voiceMeta['voice'] ?? 'Kore');
                if (str_starts_with($geminiVoice, 'voice_custom_') && ! empty($voiceMeta['gender'])) {
                    $geminiVoice = $voiceMeta['gender'] === 'male' ? 'Puck' : 'Kore';
                }

                $response = Http::withHeaders([
                    'x-goog-api-key' => $geminiKey,
                ])->timeout(35)->post('https://generativelanguage.googleapis.com/v1beta/interactions', [
                    'model' => 'gemini-3.8-flash-tts',
                    'input' => [[
                        'type' => 'user_input',
                        'content' => [[
                            'type' => 'text',
                            'text' => $scriptText,
                            'annotations' => [[
                                'type' => 'speech_metadata',
                                'style' => $stylePrompt,
                            ]],
                        ]],
                    ]],
                    'response_format' => ['type' => 'audio'],
                    'generation_config' => [
                        'speech_config' => [
                            ['voice' => $geminiVoice],
                        ],
                    ],
                ]);

                if ($response->successful()) {
                    $audioB64 = $this->extractInteractionAudio($response->json());
                    if (is_string($audioB64) && $audioB64 !== '') {
                        file_put_contents($outputPath, base64_decode($audioB64));
                        if (file_exists($outputPath) && filesize($outputPath) > 256) {
                            return 'gemini-3.8-flash-tts';
                        }
                    }
                }
            } catch (Throwable $e) {
                Log::warning('Gemini 3.8 Flash TTS fallback triggered: '.$e->getMessage());
            }
        }

        // 2. Secondary: OpenAI gpt-4o-mini-tts with expressive instructions
        if (! empty($openaiKey)) {
            try {
                $cleanForOpenAi = $this->convertVocalTagsForOpenAi($scriptText);
                $response = Http::withToken($openaiKey)
                    ->timeout(25)
                    ->post('https://api.openai.com/v1/audio/speech', [
                        'model' => 'gpt-4o-mini-tts',
                        'voice' => $voiceMeta['openai_voice'] ?? 'nova',
                        'input' => $cleanForOpenAi,
                        'instructions' => "Speak like a real human creator ({$stylePrompt}). Include natural breathing, micro-pauses on ellipses, and warm studio inflection.",
                        'response_format' => 'wav',
                    ]);

                if ($response->successful() && strlen($response->body()) > 256) {
                    file_put_contents($outputPath, $response->body());

                    return 'openai-gpt-4o-mini-tts';
                }
            } catch (Throwable $e) {
                Log::warning('OpenAI TTS fallback triggered: '.$e->getMessage());
            }
        }

        // 3. Local dev synthesis (macOS `say` with prosody pauses or FFmpeg synthesized speech)
        $this->synthesizeLocalSpeech($scriptText, $voiceMeta, $outputPath);

        return 'local-studio-tts';
    }

    /**
     * Local fallback speech synthesis so local development works without external API keys.
     *
     * @param  array<string, mixed>  $voiceMeta
     */
    protected function synthesizeLocalSpeech(string $scriptText, array $voiceMeta, string $outputPath): void
    {
        $spokenText = $this->convertVocalTagsForLocalSpeech($scriptText);
        $aiffPath = $outputPath.'.aiff';

        if (PHP_OS_FAMILY === 'Darwin' && is_executable('/usr/bin/say')) {
            $macVoice = (string) ($voiceMeta['macos_voice'] ?? 'Samantha');
            $process = new Process([
                '/usr/bin/say',
                '-v', $macVoice,
                '-r', '178',
                '-o', $aiffPath,
                $spokenText,
            ]);
            $process->setTimeout(60);
            $process->run();

            if (! $process->isSuccessful() || ! file_exists($aiffPath)) {
                // Retry with system default voice if named voice is not installed
                $fallbackProcess = new Process([
                    '/usr/bin/say',
                    '-r', '178',
                    '-o', $aiffPath,
                    $spokenText,
                ]);
                $fallbackProcess->setTimeout(60);
                $fallbackProcess->run();
            }

            if (file_exists($aiffPath)) {
                $conv = new Process([
                    $this->ffmpeg->binary(),
                    '-y',
                    '-i', $aiffPath,
                    '-ar', '24000',
                    '-ac', '1',
                    $outputPath,
                ]);
                $conv->setTimeout(60);
                $conv->run();
                @unlink($aiffPath);

                if (file_exists($outputPath) && filesize($outputPath) > 256) {
                    return;
                }
            }
        }

        // Universal cross-platform fallback using FFmpeg harmonic voice cadence
        $words = max(3, str_word_count(strip_tags($scriptText)));
        $duration = max(2.0, min(30.0, round($words / 2.6, 1)));
        $freq = ($voiceMeta['gender'] ?? 'female') === 'male' ? 135 : 210;

        $process = new Process([
            $this->ffmpeg->binary(),
            '-y',
            '-f', 'lavfi',
            '-i', "sine=frequency={$freq}:sample_rate=24000:duration={$duration}",
            '-af', 'tremolo=f=4.5:d=0.65,lowpass=f=1800,volume=0.25',
            $outputPath,
        ]);
        $process->setTimeout(30);
        $process->run();
    }

    /**
     * Heuristic humanizer that injects natural breaths, pauses, and conversational emphasis.
     */
    public function heuristicHumanize(string $text, string $style = 'conversational'): string
    {
        $clean = trim($text);
        if (str_contains($clean, '<breath>') || str_contains($clean, '<short pause>')) {
            return $clean;
        }

        // Split into sentences
        $sentences = preg_split('/(?<=[.!?])\s+/', $clean, -1, PREG_SPLIT_NO_EMPTY) ?: [$clean];
        $out = [];

        foreach ($sentences as $idx => $sentence) {
            $s = trim($sentence);
            if ($idx === 0) {
                // Add an opening hook pause or breath
                if ($style === 'excited_reaction') {
                    $s = '<gasp> '.$s;
                } elseif ($style === 'dramatic_hook') {
                    $s = 'Wait <short pause> '.$s;
                } else {
                    $s = '<breath> '.$s;
                }
            } elseif ($idx === 1) {
                $s = '<short pause> '.$s;
            } elseif ($idx % 2 === 0) {
                $s = '<breath> '.$s;
            }

            // Emphasize power words naturally
            $s = preg_replace_callback(
                '/\b(never|always|actually|nobody|everyone|secret|truth|insane|wild|everything|literally|stop)\b/i',
                fn (array $m) => strtoupper($m[1]),
                $s
            ) ?? $s;

            // Replace commas or dashes with micro-pauses occasionally
            $s = preg_replace('/,\s+/', ', <short pause> ', $s, 1) ?? $s;

            $out[] = $s;
        }

        if ($style === 'excited_reaction' && count($out) > 0) {
            $out[count($out) - 1] .= ' <chuckle>';
        }

        return implode(' ', $out);
    }

    /**
     * Extract text from a Gemini Interactions API JSON payload.
     *
     * @param  array<string, mixed>|null  $payload
     */
    protected function extractInteractionText(?array $payload): ?string
    {
        if (! is_array($payload)) {
            return null;
        }

        if (! empty($payload['output_text']) && is_string($payload['output_text'])) {
            return $payload['output_text'];
        }

        $steps = $payload['steps'] ?? [];
        if (is_array($steps)) {
            for ($i = count($steps) - 1; $i >= 0; $i--) {
                $step = $steps[$i];
                if (($step['type'] ?? '') === 'model_output' && is_array($step['content'] ?? null)) {
                    foreach ($step['content'] as $part) {
                        if (($part['type'] ?? '') === 'text' && ! empty($part['text'])) {
                            return (string) $part['text'];
                        }
                    }
                }
            }
        }

        return null;
    }

    /**
     * Extract base64 audio data from a Gemini Interactions API JSON payload.
     *
     * @param  array<string, mixed>|null  $payload
     */
    protected function extractInteractionAudio(?array $payload): ?string
    {
        if (! is_array($payload)) {
            return null;
        }

        if (! empty($payload['output_audio']['data']) && is_string($payload['output_audio']['data'])) {
            return $payload['output_audio']['data'];
        }

        $steps = $payload['steps'] ?? [];
        if (is_array($steps)) {
            for ($i = count($steps) - 1; $i >= 0; $i--) {
                $step = $steps[$i];
                if (($step['type'] ?? '') === 'model_output' && is_array($step['content'] ?? null)) {
                    foreach (array_reverse($step['content']) as $part) {
                        if (($part['type'] ?? '') === 'audio' && ! empty($part['data'])) {
                            return (string) $part['data'];
                        }
                    }
                }
            }
        }

        return null;
    }

    protected function convertVocalTagsForOpenAi(string $script): string
    {
        $map = [
            '<short pause>' => '... ',
            '<long pause>' => '...... ',
            '<breath>' => '... ',
            '<heavy breath>' => '... ',
            '<exhales>' => '... ',
            '<sigh>' => '*sigh* ... ',
            '<chuckle>' => 'haha, ',
            '<laugh>' => 'haha! ',
            '<gasp>' => 'oh! ',
            '<whispers>' => '',
        ];

        $text = str_ireplace(array_keys($map), array_values($map), $script);

        return trim(preg_replace('/<[^>]+>/', ' ', $text) ?? $text);
    }

    protected function convertVocalTagsForLocalSpeech(string $script): string
    {
        $map = [
            '<short pause>' => ' [[slnc 320]] ',
            '<long pause>' => ' [[slnc 650]] ',
            '<breath>' => ' [[slnc 220]] ',
            '<heavy breath>' => ' [[slnc 300]] ',
            '<exhales>' => ' [[slnc 250]] ',
            '<sigh>' => ' [[slnc 350]] ',
            '<chuckle>' => ' [[slnc 180]] ',
            '<laugh>' => ' [[slnc 200]] ',
            '<gasp>' => ' [[slnc 200]] ',
            '<whispers>' => ' ',
        ];

        $text = str_ireplace(array_keys($map), array_values($map), $script);

        return trim(preg_replace('/<[^>]+>/', ' ', $text) ?? $text);
    }

    /**
     * @return array<string, mixed>
     */
    protected function resolveVoiceMeta(User $user, string $voiceId): array
    {
        foreach ($this->getUserCustomVoices($user) as $custom) {
            if (($custom['id'] ?? '') === $voiceId || ($custom['voice'] ?? '') === $voiceId) {
                return $custom;
            }
        }

        foreach (self::VOICES as $prebuilt) {
            if ($prebuilt['id'] === $voiceId || $prebuilt['voice'] === $voiceId) {
                return $prebuilt;
            }
        }

        return self::VOICES[0];
    }

    /**
     * @return list<array<string, mixed>>
     */
    protected function getUserCustomVoices(User $user): array
    {
        try {
            $raw = SiteSetting::get("user_custom_voices_{$user->id}");
            if (is_array($raw)) {
                return $raw;
            }
            if (is_string($raw) && $raw !== '') {
                $decoded = json_decode($raw, true);

                return is_array($decoded) ? $decoded : [];
            }
        } catch (Throwable) {
            // ignore
        }

        return [];
    }

    /**
     * @param  list<array<string, mixed>>  $voices
     */
    protected function saveUserCustomVoices(User $user, array $voices): void
    {
        try {
            SiteSetting::set("user_custom_voices_{$user->id}", json_encode(array_values($voices)));
        } catch (Throwable $e) {
            Log::warning('Could not persist custom voice: '.$e->getMessage());
        }
    }
}

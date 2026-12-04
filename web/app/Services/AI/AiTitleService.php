<?php

namespace App\Services\AI;

use App\Models\Clip;
use App\Models\User;
use App\Services\QuotaService;
use Exception;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AiTitleService
{
    public function __construct(
        protected QuotaService $quotaService
    ) {}

    /**
     * Generate AI title, alternatives, hashtags and virality score for a clip.
     *
     * @param  array{style?: string, audience?: string, topic?: string, custom_prompt?: string}  $options
     * @return array{title: string, title_alternatives: array<int, string>, hashtags: array<int, string>, virality_score: int, virality_reason: string}
     */
    public function generateForClip(Clip $clip, User $user, array $options = []): array
    {
        // 1. Quota check (1 AI minute per generation)
        if (! $this->quotaService->canUseAiMinutes($user, 1)) {
            throw new Exception('AI title suggestions and viral content generation are exclusive to SmartSplit Pro. Upgrade to get 120 AI minutes every month.');
        }

        $style = $options['style'] ?? 'curiosity';
        $topic = $options['topic'] ?? ($clip->title ?: 'Viral Moment');
        $durationSec = (int) round($clip->duration_ms / 1000);

        $result = $this->queryLlm($topic, $durationSec, $style, $options['custom_prompt'] ?? null);

        // Record AI quota usage upon success
        $this->quotaService->recordAiMinutes($user, 1);

        // Update the clip record
        $clip->update([
            'title' => $result['title'],
            'title_alternatives' => $result['title_alternatives'],
            'hashtags' => $result['hashtags'],
        ]);

        return $result;
    }

    /**
     * Query LLM or fall back to high-conversion prompt heuristics.
     *
     * @return array{title: string, title_alternatives: array<int, string>, hashtags: array<int, string>, virality_score: int, virality_reason: string}
     */
    protected function queryLlm(string $topic, int $durationSec, string $style, ?string $customPrompt = null): array
    {
        $openaiKey = config('services.openai.api_key');
        $geminiKey = config('services.gemini.api_key');

        if (! empty($openaiKey)) {
            try {
                $response = Http::withToken($openaiKey)
                    ->timeout(12)
                    ->post('https://api.openai.com/v1/chat/completions', [
                        'model' => 'gpt-4o-mini',
                        'messages' => [
                            [
                                'role' => 'system',
                                'content' => 'You are a viral social media strategist specializing in TikTok, Reels, and Shorts. Return ONLY a valid JSON object with: "title" (under 60 chars, high curiosity), "title_alternatives" (3 distinct alternative titles), "hashtags" (array of 3-5 lowercase tags without hash symbol), "virality_score" (integer 70-98), "virality_reason" (1 sentence explanation).',
                            ],
                            [
                                'role' => 'user',
                                'content' => "Create titles for a {$durationSec}-second clip. Topic/context: {$topic}. Style preference: {$style}.".($customPrompt ? " Extra instructions: {$customPrompt}" : ''),
                            ],
                        ],
                        'response_format' => ['type' => 'json_object'],
                        'temperature' => 0.8,
                    ]);

                if ($response->successful()) {
                    $json = json_decode($response->json('choices.0.message.content'), true);
                    if (is_array($json) && isset($json['title'])) {
                        return [
                            'title' => (string) $json['title'],
                            'title_alternatives' => array_values(array_map('strval', (array) ($json['title_alternatives'] ?? []))),
                            'hashtags' => array_values(array_map('strval', (array) ($json['hashtags'] ?? []))),
                            'virality_score' => (int) ($json['virality_score'] ?? 85),
                            'virality_reason' => (string) ($json['virality_reason'] ?? 'Strong curiosity hook with clear emotional payoff.'),
                        ];
                    }
                }
            } catch (\Throwable $e) {
                Log::warning('OpenAI title generation fallback triggered: '.$e->getMessage());
            }
        }

        if (! empty($geminiKey)) {
            try {
                $promptText = "You are a viral social media strategist specializing in TikTok, Reels, and Shorts. Return ONLY a valid JSON object with: \"title\" (under 60 chars, high curiosity), \"title_alternatives\" (3 distinct alternative titles), \"hashtags\" (array of 3-5 lowercase tags without hash symbol), \"virality_score\" (integer 70-98), \"virality_reason\" (1 sentence explanation).\n\nCreate titles for a {$durationSec}-second clip. Topic/context: {$topic}. Style preference: {$style}.".($customPrompt ? " Extra instructions: {$customPrompt}" : '');

                $response = Http::timeout(12)
                    ->post("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key={$geminiKey}", [
                        'contents' => [
                            [
                                'role' => 'user',
                                'parts' => [
                                    ['text' => $promptText],
                                ],
                            ],
                        ],
                        'generationConfig' => [
                            'responseMimeType' => 'application/json',
                            'temperature' => 0.8,
                        ],
                    ]);

                if ($response->successful()) {
                    $rawText = $response->json('candidates.0.content.parts.0.text');
                    $json = json_decode($rawText, true);
                    if (is_array($json) && isset($json['title'])) {
                        return [
                            'title' => (string) $json['title'],
                            'title_alternatives' => array_values(array_map('strval', (array) ($json['title_alternatives'] ?? []))),
                            'hashtags' => array_values(array_map('strval', (array) ($json['hashtags'] ?? []))),
                            'virality_score' => (int) ($json['virality_score'] ?? 88),
                            'virality_reason' => (string) ($json['virality_reason'] ?? 'High curiosity hook designed for maximum retention.'),
                        ];
                    }
                }
            } catch (\Throwable $e) {
                Log::warning('Gemini title generation fallback triggered: '.$e->getMessage());
            }
        }

        // Smart fallback templates tailored to social virality
        return $this->getHeuristicViralTitles($topic, $style);
    }

    /**
     * Smart heuristic title generator when no LLM key is configured.
     *
     * @return array{title: string, title_alternatives: array<int, string>, hashtags: array<int, string>, virality_score: int, virality_reason: string}
     */
    public function getHeuristicViralTitles(string $topic, string $style): array
    {
        $cleanTopic = rtrim(trim($topic), '.?!');

        $templates = [
            'curiosity' => [
                'main' => "Why {$cleanTopic} changes everything you thought you knew",
                'alt1' => "Nobody talks about this part of {$cleanTopic}",
                'alt2' => "The real reason {$cleanTopic} actually happens",
                'alt3' => "Watch this before you deal with {$cleanTopic}",
                'reason' => 'Curiosity gap encourages high completion rate and replay value.',
                'score' => 88,
            ],
            'direct' => [
                'main' => "The truth about {$cleanTopic} in 60 seconds",
                'alt1' => "3 things you need to know about {$cleanTopic}",
                'alt2' => "Stop making this mistake with {$cleanTopic}",
                'alt3' => "How to handle {$cleanTopic} like a pro",
                'reason' => 'Direct bold statement establishes immediate authority.',
                'score' => 84,
            ],
            'faith' => [
                'main' => "Why fear always shows up right before {$cleanTopic}",
                'alt1' => "God is preparing you for {$cleanTopic}",
                'alt2' => "Don't give up right before your breakthrough",
                'alt3' => "What to remember when {$cleanTopic} gets tough",
                'reason' => 'High emotional resonance and community shareability.',
                'score' => 92,
            ],
            'shock' => [
                'main' => "I was NOT expecting {$cleanTopic} to end like this",
                'alt1' => "Wait until you see what happens with {$cleanTopic}",
                'alt2' => "The wildest moment with {$cleanTopic}",
                'alt3' => "This is why {$cleanTopic} went completely viral",
                'reason' => 'Strong pattern interrupt designed to maximize 3-second hold rate.',
                'score' => 90,
            ],
        ];

        $matched = $templates[$style] ?? $templates['curiosity'];

        // Extract topic keywords for hashtags
        $words = preg_split('/\s+/', strtolower(preg_replace('/[^a-zA-Z0-9\s]/', '', $cleanTopic)));
        $words = array_filter((array) $words, fn ($w) => strlen($w) > 3 && ! in_array($w, ['this', 'that', 'with', 'from', 'about', 'your', 'have']));
        $tags = array_slice(array_values($words), 0, 3);
        if (empty($tags)) {
            $tags = ['viral', 'trending', 'shorts'];
        } else {
            $tags[] = 'trending';
            $tags[] = 'viralclips';
        }

        return [
            'title' => $matched['main'],
            'title_alternatives' => [$matched['alt1'], $matched['alt2'], $matched['alt3']],
            'hashtags' => $tags,
            'virality_score' => $matched['score'],
            'virality_reason' => $matched['reason'],
        ];
    }
}

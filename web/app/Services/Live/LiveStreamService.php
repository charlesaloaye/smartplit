<?php

namespace App\Services\Live;

use App\Jobs\ProcessVideoSplitJob;
use App\Models\Asset;
use App\Models\LiveChatMessage;
use App\Models\LiveStream;
use App\Models\LiveStreamTarget;
use App\Models\ProcessingJob;
use App\Models\SocialAccount;
use App\Models\Split;
use App\Models\StreamDestination;
use App\Models\User;
use App\Services\QuotaService;
use Illuminate\Support\Str;

class LiveStreamService
{
    public function __construct(
        protected QuotaService $quotaService,
    ) {}

    /**
     * Get destinations available for live multistreaming.
     *
     * @return array<int, array<string, mixed>>
     */
    public function getDestinations(User $user): array
    {
        $platformConfigs = [
            'tiktok' => ['name' => 'TikTok LIVE', 'initial' => 'T', 'color' => '#111827'],
            'facebook' => ['name' => 'Facebook Live', 'initial' => 'F', 'color' => '#1877F2'],
            'youtube' => ['name' => 'YouTube Live', 'initial' => 'Y', 'color' => '#CC0000'],
            'instagram' => ['name' => 'Instagram Live', 'initial' => 'I', 'color' => '#C13584'],
            'x' => ['name' => 'X', 'initial' => 'X', 'color' => '#111827'],
        ];

        $socialAccounts = $user->socialAccounts()->get()->keyBy('platform');
        $destinations = [];

        foreach ($platformConfigs as $platform => $meta) {
            /** @var SocialAccount|null $account */
            $account = $socialAccounts->get($platform);

            if (! $account) {
                $destinations[] = [
                    'id' => $platform,
                    'type' => 'platform',
                    'name' => $meta['name'],
                    'initial' => $meta['initial'],
                    'color' => $meta['color'],
                    'state' => 'disconnected',
                    'chip' => 'Not connected',
                    'reason' => "Connect your {$meta['name']} account to stream there.",
                    'action' => "Connect {$meta['name']}",
                    'href' => '/connections',
                    'viewers' => 0,
                    'connected' => false,
                ];

                continue;
            }

            // Determine status
            $state = 'ready';
            $chip = 'Ready · live access confirmed';
            $reason = null;
            $action = null;
            $href = null;

            if ($account->live_status === 'pending') {
                $state = 'pending';
                $chip = 'Waiting on YouTube';
                $reason = 'Live streaming is being turned on for this channel. YouTube says this can take up to 24 hours.';
                $action = 'Open YouTube Studio';
                $href = 'https://studio.youtube.com';
            } elseif ($account->live_status === 'needs_permission' || ! $account->can_post) {
                $state = 'needs_access';
                $chip = 'Needs permission';
                $reason = 'Connected for posting only. Allow live access so we can stream to this account.';
                $action = 'Allow live access';
                $href = '/connections#live';
            } elseif ($account->live_status === 'ineligible') {
                $state = 'ineligible';
                $chip = 'Not eligible yet';
                $reason = 'Account does not meet live streaming criteria on this platform.';
                $action = 'View requirements';
                $href = '#';
            }

            $destinations[] = [
                'id' => $platform,
                'account_id' => $account->id,
                'type' => 'platform',
                'name' => $meta['name'],
                'initial' => $meta['initial'],
                'color' => $meta['color'],
                'state' => $state,
                'chip' => $chip,
                'reason' => $reason,
                'action' => $action,
                'href' => $href,
                'viewers' => 0,
                'connected' => true,
            ];
        }

        // Add custom RTMP destinations
        $customDests = $user->streamDestinations()->get();
        foreach ($customDests as $custom) {
            $destinations[] = [
                'id' => "custom_{$custom->id}",
                'custom_id' => $custom->id,
                'type' => 'custom',
                'name' => $custom->name,
                'initial' => strtoupper(substr($custom->name, 0, 1)),
                'color' => '#10B981',
                'state' => 'ready',
                'chip' => 'Custom RTMP',
                'reason' => null,
                'action' => null,
                'href' => null,
                'viewers' => 0,
                'server_url' => $custom->server_url,
                'connected' => true,
            ];
        }

        return $destinations;
    }

    /**
     * Start a live stream.
     *
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function startStream(User $user, array $payload): array
    {
        if (! $this->quotaService->canLiveStream($user)) {
            abort(403, 'You have reached your live streaming hours limit for this month. Upgrade to Premium for 8 hours per month.');
        }

        $ingestKey = 'ss_live_'.Str::random(16);
        $title = ! empty($payload['title']) ? (string) $payload['title'] : 'Live Stream - '.now()->format('M j, Y');
        $scene = ! empty($payload['scene']) ? (string) $payload['scene'] : 'cam';
        $clipAfter = isset($payload['clip_after']) ? (bool) $payload['clip_after'] : true;

        $stream = LiveStream::create([
            'user_id' => $user->id,
            'title' => $title,
            'status' => 'live',
            'scene' => $scene,
            'ingest_key' => $ingestKey,
            'started_at' => now(),
            'clip_after' => $clipAfter,
        ]);

        // Attach targets
        $targets = ! empty($payload['targets']) && is_array($payload['targets']) ? $payload['targets'] : [];
        foreach ($targets as $targetId) {
            if (str_starts_with((string) $targetId, 'custom_')) {
                $customId = (int) str_replace('custom_', '', (string) $targetId);
                $custom = StreamDestination::where('user_id', $user->id)->find($customId);
                if ($custom) {
                    LiveStreamTarget::create([
                        'live_stream_id' => $stream->id,
                        'stream_destination_id' => $custom->id,
                        'rtmp_url' => $custom->server_url,
                        'health' => 'good',
                    ]);
                }
            } else {
                $account = SocialAccount::where('user_id', $user->id)->where('platform', (string) $targetId)->first();
                if ($account) {
                    LiveStreamTarget::create([
                        'live_stream_id' => $stream->id,
                        'social_account_id' => $account->id,
                        'health' => 'good',
                    ]);
                }
            }
        }

        $rtmpBase = rtrim((string) config('services.mediamtx.rtmp_url', 'rtmp://localhost:1935/live'), '/');
        $webrtcBase = rtrim((string) config('services.mediamtx.webrtc_url', 'http://localhost:8889/live'), '/');
        $hlsBase = rtrim((string) config('services.mediamtx.hls_url', 'http://localhost:8888/live'), '/');

        return [
            'stream' => $stream->load('targets'),
            'rtmp_ingest_url' => $rtmpBase,
            'stream_key' => $ingestKey,
            'full_rtmp_url' => "{$rtmpBase}/{$ingestKey}",
            'webrtc_preview_url' => "{$webrtcBase}/{$ingestKey}",
            'hls_url' => "{$hlsBase}/{$ingestKey}/index.m3u8",
        ];
    }

    /**
     * Stop a live stream and handle recording & clip-after-live.
     *
     * @return array<string, mixed>
     */
    public function stopStream(LiveStream $stream): array
    {
        $stream->status = 'ended';
        $stream->ended_at = now();
        $stream->save();

        // Calculate duration in minutes
        $started = $stream->started_at ?? now();
        $durationSeconds = max(1, now()->diffInSeconds($started));
        $durationMinutes = round($durationSeconds / 60.0, 2);

        $this->quotaService->recordLiveStreamMinutes($stream->user, $durationMinutes);

        // Create or locate recording asset
        $recordingPath = "recordings/{$stream->ingest_key}.mp4";
        $asset = Asset::create([
            'uuid' => (string) Str::uuid(),
            'user_id' => $stream->user_id,
            'kind' => 'live_recording',
            'disk' => 'local',
            'path' => $recordingPath,
            'mime' => 'video/mp4',
            'size_bytes' => 50000000, // estimated
            'duration' => $durationSeconds,
            'width' => 1920,
            'height' => 1080,
            'expires_at' => now()->addDays($stream->user->plan?->clip_retention_days ?? 7),
        ]);

        $stream->recording_asset_id = $asset->id;
        $stream->save();

        $splitJob = null;
        if ($stream->clip_after) {
            $job = ProcessingJob::create([
                'uuid' => (string) Str::uuid(),
                'user_id' => $stream->user_id,
                'type' => 'split',
                'queue' => 'ffmpeg-split',
                'status' => 'queued',
                'progress' => 0,
                'stage_label' => 'Queued for live clip splitting',
                'input' => [
                    'asset_id' => $asset->id,
                    'title' => "Live Highlights: {$stream->title}",
                    'mode' => 'scene',
                    'clip_length' => 45,
                    'snap_to_pause' => true,
                    'frame' => '9_16',
                    'format' => 'mp4_1080p',
                ],
            ]);

            $split = Split::create([
                'job_id' => $job->id,
                'user_id' => $stream->user_id,
                'source_asset_id' => $asset->id,
                'mode' => 'scene',
                'clip_length' => 45,
                'snap_to_pause' => true,
                'frame' => '9_16',
                'format' => 'mp4_1080p',
            ]);

            ProcessVideoSplitJob::dispatch($job);
            $splitJob = $job;
        }

        return [
            'stream' => $stream->fresh()->load('recordingAsset', 'targets'),
            'duration_minutes' => $durationMinutes,
            'recording_asset' => $asset,
            'split_job' => $splitJob,
        ];
    }

    /**
     * Get live chat feed.
     *
     * @return array<string, mixed>
     */
    public function getChatFeed(LiveStream $stream): array
    {
        $messages = $stream->chatMessages()
            ->orderBy('sent_at', 'asc')
            ->get();

        $marks = ['tiktok' => '#111827', 'youtube' => '#CC0000', 'facebook' => '#1877F2', 'instagram' => '#C13584'];
        $initials = ['tiktok' => 'T', 'youtube' => 'Y', 'facebook' => 'F', 'instagram' => 'I'];

        $formatted = [];
        foreach ($messages as $msg) {
            $p = strtolower($msg->platform);
            $time = $msg->sent_at ? $msg->sent_at->format('H:i') : now()->format('H:i');

            $formatted[] = [
                'id' => $msg->id,
                'platform' => $p,
                'initial' => $initials[$p] ?? strtoupper(substr($p, 0, 1)),
                'color' => $marks[$p] ?? '#4B5563',
                'author' => $msg->author,
                'body' => $msg->body,
                'time' => $time,
            ];
        }

        return [
            'messages' => $formatted,
            'total' => count($formatted),
        ];
    }

    /**
     * Post a chat message.
     *
     * @param  array<string, mixed>  $data
     */
    public function postChatMessage(LiveStream $stream, array $data): LiveChatMessage
    {
        return LiveChatMessage::create([
            'live_stream_id' => $stream->id,
            'platform' => ! empty($data['platform']) ? (string) $data['platform'] : 'smartsplit',
            'author' => (string) ($data['author'] ?? 'Host'),
            'body' => (string) $data['body'],
            'sent_at' => now(),
        ]);
    }
}

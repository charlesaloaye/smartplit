<?php

namespace App\Jobs\Auth;

use App\Models\User;
use App\Support\TemporaryUrl;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use ZipArchive;

class ExportUserDataJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(public User $user) {}

    public function handle(): void
    {
        $mediaLinks = [];
        foreach ($this->user->assets as $asset) {
            $mediaLinks[] = [
                'id' => $asset->id,
                'filename' => $asset->name,
                'url' => TemporaryUrl::for($asset->path, 60),
            ];
        }

        $userData = [
            'profile' => [
                'id' => $this->user->getPublicId(),
                'name' => $this->user->name,
                'email' => $this->user->email,
                'timezone' => $this->user->timezone,
                'created_at' => $this->user->created_at?->toIso8601String(),
            ],
            'projects' => $this->user->splits()->with('clips')->get()->toArray(),
            'scheduled_posts' => $this->user->scheduledPosts()->get()->toArray(),
            'reactions' => $this->user->reactions()->get()->toArray(),
            'media_links' => $mediaLinks,
        ];

        $json = json_encode($userData, JSON_PRETTY_PRINT);
        $zipPath = "exports/user_{$this->user->id}_export_".now()->timestamp.'.zip';
        $tempFile = tempnam(sys_get_temp_dir(), 'export_');

        if ($tempFile && $json) {
            $zip = new ZipArchive;
            if ($zip->open($tempFile, ZipArchive::CREATE | ZipArchive::OVERWRITE) === true) {
                $zip->addFromString('data.json', $json);
                $zip->close();

                Storage::disk('media')->put($zipPath, file_get_contents($tempFile));
                unlink($tempFile);
            }
        }

        // Email download link
        $downloadUrl = TemporaryUrl::for($zipPath, 60 * 24); // 24 hours
        Mail::raw("Your SmartSplit data export is ready. You can download your data archive here:\n\n{$downloadUrl}\n\nThis link will expire in 24 hours.", function ($message) {
            $message->to($this->user->email)
                ->subject('Your SmartSplit Data Export');
        });
    }
}

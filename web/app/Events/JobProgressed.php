<?php

namespace App\Events;

use App\Models\ProcessingJob;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Carbon;

class JobProgressed implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public ProcessingJob $job) {}

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('users.'.$this->job->user_id),
        ];
    }

    public function broadcastAs(): string
    {
        return 'job.progressed';
    }

    public function broadcastWith(): array
    {
        return [
            'uuid' => $this->job->uuid,
            'id' => $this->job->id,
            'type' => $this->job->type,
            'queue' => $this->job->queue,
            'status' => $this->job->status,
            'progress' => $this->job->progress,
            'stage_label' => $this->job->stage_label,
            'error_code' => $this->job->error_code,
            'error_message' => $this->job->error_message,
            'output' => $this->job->output,
            'started_at' => $this->job->started_at ? Carbon::parse($this->job->started_at)->toISOString() : null,
            'finished_at' => $this->job->finished_at ? Carbon::parse($this->job->finished_at)->toISOString() : null,
        ];
    }
}

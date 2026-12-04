<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class EmailCodeNotification extends Notification
{
    use Queueable;

    public function __construct(
        public string $code,
        public string $purpose
    ) {}

    public function via(mixed $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(mixed $notifiable): MailMessage
    {
        $subject = match ($this->purpose) {
            'verify_email' => 'Verify your SmartSplit email',
            'reset_password' => 'Reset your SmartSplit password',
            'change_email' => 'Confirm your new email address',
            default => 'Your SmartSplit verification code',
        };

        return (new MailMessage)
            ->subject($subject)
            ->greeting('Hello!')
            ->line('Your 6-digit verification code is:')
            ->line("# {$this->code}")
            ->line('This code is valid for 15 minutes. If you did not request this, you can safely ignore this email.');
    }
}

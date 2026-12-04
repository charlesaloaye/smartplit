<?php

namespace App\Services\Auth;

use App\Models\EmailCode;
use App\Models\User;
use App\Notifications\EmailCodeNotification;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;

class EmailCodeService
{
    /**
     * Send a 6-digit verification code.
     * Rules: valid 15 mins, max 5 attempts, 45-second cooldown between resends, max 5 sends per hour.
     */
    public function send(string $email, string $purpose, ?User $user = null): string
    {
        // 1. Check max 5 sends per hour
        $sendsInLastHour = EmailCode::where('email', $email)
            ->where('purpose', $purpose)
            ->where('created_at', '>=', now()->subHour())
            ->count();

        if ($sendsInLastHour >= 5) {
            throw ValidationException::withMessages([
                'email' => ['Too many code requests. You can request up to 5 codes per hour. Please try again later.'],
            ]);
        }

        // 2. Check 45 seconds cooldown
        $latest = EmailCode::where('email', $email)
            ->where('purpose', $purpose)
            ->latest('created_at')
            ->first();

        if ($latest && $latest->created_at->diffInSeconds(now()) < 45) {
            $remaining = 45 - $latest->created_at->diffInSeconds(now());
            throw ValidationException::withMessages([
                'email' => ["Please wait {$remaining} seconds before requesting a new code."],
            ]);
        }

        // 3. Generate 6 digit code
        $rawCode = (string) random_int(100000, 999999);

        // Invalidate previous unexpired codes for this purpose
        EmailCode::where('email', $email)
            ->where('purpose', $purpose)
            ->delete();

        EmailCode::create([
            'user_id' => $user?->id,
            'email' => $email,
            'purpose' => $purpose,
            'code_hash' => Hash::make($rawCode),
            'attempts' => 0,
            'expires_at' => now()->addMinutes(15),
        ]);

        // Send notification
        if ($user) {
            $user->notify(new EmailCodeNotification($rawCode, $purpose));
        } else {
            Notification::route('mail', $email)->notify(new EmailCodeNotification($rawCode, $purpose));
        }

        return $rawCode;
    }

    /**
     * Verify a 6-digit code.
     */
    public function verify(string $email, string $purpose, string $code): bool
    {
        $record = EmailCode::where('email', $email)
            ->where('purpose', $purpose)
            ->latest()
            ->first();

        if (! $record) {
            throw ValidationException::withMessages([
                'code' => ['Invalid verification code.'],
            ]);
        }

        if ($record->isExpired()) {
            throw ValidationException::withMessages([
                'code' => ['This verification code has expired. Please request a new one.'],
            ]);
        }

        if ($record->hasExceededAttempts()) {
            throw ValidationException::withMessages([
                'code' => ['Too many invalid attempts. Please request a new code.'],
            ]);
        }

        if (! $record->verify($code)) {
            $remaining = 5 - $record->attempts;
            throw ValidationException::withMessages([
                'code' => ["Invalid verification code. {$remaining} attempts remaining."],
            ]);
        }

        // Clean up on success
        $record->delete();

        return true;
    }
}

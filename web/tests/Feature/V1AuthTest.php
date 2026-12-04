<?php

use App\Jobs\Auth\ExportUserDataJob;
use App\Models\Asset;
use App\Models\AuthProvider;
use App\Models\Clip;
use App\Models\EmailCode;
use App\Models\Plan;
use App\Models\ProcessingJob;
use App\Models\ScheduledPost;
use App\Models\SocialAccount;
use App\Models\Split;
use App\Models\Subscription;
use App\Models\User;
use App\Notifications\EmailCodeNotification;
use App\Services\Auth\SocialTokenVerifierInterface;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

beforeEach(function () {
    Plan::firstOrCreate([
        'slug' => 'free',
    ], [
        'name' => 'Free',
        'is_active' => true,
        'downloads_per_day' => 5,
        'max_file_size_bytes' => 104857600,
        'processing_minutes_per_month' => 30,
        'ai_minutes_per_month' => 10,
        'price' => 0.00,
    ]);

    Route::middleware(['auth:sanctum', 'verified'])->get('/api/v1/test/verified-only', function () {
        return response()->json(['data' => ['allowed' => true]]);
    });
});

test('user can register with password rules, creates unverified user, sends 6-digit email code, returns token', function () {
    Notification::fake();

    $response = $this->postJson('/api/v1/auth/register', [
        'name' => 'Charles Techy',
        'email' => 'charles@smartsplit.app',
        'password' => 'SecurePass123',
        'agreed_terms' => true,
        'device_name' => 'iPhone 15 Pro',
    ]);

    $response->assertStatus(201)
        ->assertJson([
            'data' => [
                'user' => [
                    'name' => 'Charles Techy',
                    'email' => 'charles@smartsplit.app',
                    'email_verified' => false,
                    'is_new' => true,
                ],
            ],
        ]);

    expect($response->json('data.token'))->toBeString()
        ->and($response->json('data.user.id'))->toBeString();

    $user = User::where('email', 'charles@smartsplit.app')->first();
    expect($user)->not->toBeNull()
        ->and($user->email_verified_at)->toBeNull()
        ->and($user->status)->toBe('unverified');

    // 6-digit code was saved and sent
    $codeRecord = EmailCode::where('email', 'charles@smartsplit.app')->where('purpose', 'verify_email')->first();
    expect($codeRecord)->not->toBeNull()
        ->and($codeRecord->code_hash)->not->toBeNull();

    Notification::assertSentTo($user, EmailCodeNotification::class);
});

test('registration enforces password complexity: 8+ characters, letter and number', function () {
    $response = $this->postJson('/api/v1/auth/register', [
        'name' => 'Short Pass',
        'email' => 'test@example.com',
        'password' => 'onlyletters',
        'agreed_terms' => true,
    ]);

    $response->assertStatus(422)
        ->assertJsonStructure(['error' => ['code', 'fields' => ['password']]]);
});

test('email verification: good code verifies email', function () {
    $user = User::create([
        'name' => 'Verify Me',
        'email' => 'verify@example.com',
        'password' => Hash::make('Password123'),
        'status' => 'unverified',
    ]);

    EmailCode::create([
        'user_id' => $user->id,
        'email' => $user->email,
        'purpose' => 'verify_email',
        'code_hash' => Hash::make('123456'),
        'attempts' => 0,
        'expires_at' => now()->addMinutes(15),
    ]);

    $response = $this->actingAs($user, 'sanctum')->postJson('/api/v1/auth/email/verify', [
        'code' => '123456',
    ]);

    $response->assertStatus(200)
        ->assertJson(['data' => ['email_verified' => true]]);

    expect($user->fresh()->hasVerifiedEmail())->toBeTrue()
        ->and($user->fresh()->status)->toBe('active');
});

test('email verification: bad code fails and decrements remaining attempts', function () {
    $user = User::create([
        'name' => 'Verify Bad',
        'email' => 'bad@example.com',
        'password' => Hash::make('Password123'),
        'status' => 'unverified',
    ]);

    EmailCode::create([
        'user_id' => $user->id,
        'email' => $user->email,
        'purpose' => 'verify_email',
        'code_hash' => Hash::make('123456'),
        'attempts' => 0,
        'expires_at' => now()->addMinutes(15),
    ]);

    $response = $this->actingAs($user, 'sanctum')->postJson('/api/v1/auth/email/verify', [
        'code' => '999999',
    ]);

    $response->assertStatus(422)
        ->assertJsonStructure(['error' => ['fields' => ['code']]]);

    expect($response->json('error.fields.code.0'))->toContain('4 attempts remaining');
});

test('email verification: expired code is rejected', function () {
    $user = User::create([
        'name' => 'Verify Expired',
        'email' => 'expired@example.com',
        'password' => Hash::make('Password123'),
        'status' => 'unverified',
    ]);

    EmailCode::create([
        'user_id' => $user->id,
        'email' => $user->email,
        'purpose' => 'verify_email',
        'code_hash' => Hash::make('123456'),
        'attempts' => 0,
        'expires_at' => now()->subMinute(),
    ]);

    $response = $this->actingAs($user, 'sanctum')->postJson('/api/v1/auth/email/verify', [
        'code' => '123456',
    ]);

    $response->assertStatus(422)
        ->assertJsonStructure(['error' => ['fields' => ['code']]]);

    expect($response->json('error.fields.code.0'))->toContain('expired');
});

test('email verification: resend cooldown enforces 45 second wait', function () {
    $user = User::create([
        'name' => 'Cooldown User',
        'email' => 'cooldown@example.com',
        'password' => Hash::make('Password123'),
        'status' => 'unverified',
    ]);

    EmailCode::create([
        'user_id' => $user->id,
        'email' => $user->email,
        'purpose' => 'verify_email',
        'code_hash' => Hash::make('123456'),
        'attempts' => 0,
        'expires_at' => now()->addMinutes(15),
        'created_at' => now()->subSeconds(10),
    ]);

    $response = $this->actingAs($user, 'sanctum')->postJson('/api/v1/auth/email/resend');

    $response->assertStatus(422);
    expect($response->json('error.fields.email.0'))->toContain('Please wait');
});

test('unverified user is blocked by verified middleware on actions with 403 email_not_verified', function () {
    $user = User::create([
        'name' => 'Unverified Creator',
        'email' => 'unverified@example.com',
        'password' => Hash::make('Password123'),
        'status' => 'unverified',
    ]);

    $response = $this->actingAs($user, 'sanctum')->getJson('/api/v1/test/verified-only');

    $response->assertStatus(403)
        ->assertJson([
            'error' => [
                'code' => 'email_not_verified',
            ],
        ]);
});

test('login lockout after 5 failures for 15 minutes', function () {
    $user = User::create([
        'name' => 'Lockout User',
        'email' => 'lockout@example.com',
        'password' => Hash::make('CorrectPassword1'),
    ]);

    for ($i = 0; $i < 5; $i++) {
        $res = $this->postJson('/api/v1/auth/login', [
            'email' => 'lockout@example.com',
            'password' => 'WrongPassword',
        ]);
        $res->assertStatus(422);
    }

    // 6th attempt is locked out with 429 rate_limited
    $lockedResponse = $this->postJson('/api/v1/auth/login', [
        'email' => 'lockout@example.com',
        'password' => 'CorrectPassword1',
    ]);

    $lockedResponse->assertStatus(429)
        ->assertJson([
            'error' => [
                'code' => 'rate_limited',
            ],
        ]);
});

test('password reset sends code, resets password, revokes other tokens, and returns fresh token', function () {
    Notification::fake();

    $user = User::create([
        'name' => 'Reset User',
        'email' => 'reset@example.com',
        'password' => Hash::make('OldPassword123'),
    ]);

    $token1 = $user->createToken('Old Device 1')->plainTextToken;
    $token2 = $user->createToken('Old Device 2')->plainTextToken;
    expect($user->tokens()->count())->toBe(2);

    // 1. Request forgot password code
    $forgotRes = $this->postJson('/api/v1/auth/password/forgot', [
        'email' => 'reset@example.com',
    ]);
    $forgotRes->assertStatus(200);

    $codeRecord = EmailCode::where('email', 'reset@example.com')->where('purpose', 'reset_password')->first();
    expect($codeRecord)->not->toBeNull();

    // Mock code verification using a known code
    $codeRecord->update(['code_hash' => Hash::make('654321')]);

    // 2. Submit reset
    $resetRes = $this->postJson('/api/v1/auth/password/reset', [
        'email' => 'reset@example.com',
        'code' => '654321',
        'password' => 'NewSecurePass999',
        'password_confirmation' => 'NewSecurePass999',
    ]);

    $resetRes->assertStatus(200)
        ->assertJsonStructure(['data' => ['token', 'message']]);

    // Previous tokens revoked, 1 fresh token remains
    expect($user->tokens()->count())->toBe(1);
    expect(Hash::check('NewSecurePass999', $user->fresh()->password))->toBeTrue();
});

test('social sign in creates new verified user and links existing user by email', function () {
    $mockVerifier = new class implements SocialTokenVerifierInterface
    {
        public function verify(string $provider, string $idToken): array
        {
            return [
                'provider' => $provider,
                'sub' => 'mock-google-sub-456',
                'email' => 'google.creator@example.com',
                'name' => 'Google Creator',
            ];
        }
    };

    app()->instance(SocialTokenVerifierInterface::class, $mockVerifier);

    // 1. First sign in creates user
    $response = $this->postJson('/api/v1/auth/social', [
        'provider' => 'google',
        'id_token' => 'mock-google-token',
        'name' => 'Google Creator',
    ]);

    $response->assertStatus(200)
        ->assertJson([
            'data' => [
                'user' => [
                    'email' => 'google.creator@example.com',
                    'email_verified' => true,
                ],
            ],
        ]);

    $user = User::where('email', 'google.creator@example.com')->first();
    expect($user)->not->toBeNull()
        ->and($user->authProviders()->where('provider', 'google')->exists())->toBeTrue();

    // 2. Subsequent sign in returns same user
    $secondRes = $this->postJson('/api/v1/auth/social', [
        'provider' => 'google',
        'id_token' => 'mock-google-token',
    ]);

    $secondRes->assertStatus(200);
    expect(User::where('email', 'google.creator@example.com')->count())->toBe(1);
});

test('account management: GET me, PATCH me, POST avatar, update password', function () {
    Storage::fake('public');

    $user = User::create([
        'name' => 'Profile User',
        'email' => 'profile@example.com',
        'password' => Hash::make('CurrentPassword1'),
        'timezone' => 'UTC',
    ]);

    // GET /me
    $meRes = $this->actingAs($user, 'sanctum')->getJson('/api/v1/me');
    $meRes->assertStatus(200)
        ->assertJson([
            'data' => [
                'name' => 'Profile User',
                'email' => 'profile@example.com',
                'timezone' => 'UTC',
                'has_password' => true,
                'is_new' => true,
            ],
        ]);

    // PATCH /me
    $patchRes = $this->actingAs($user, 'sanctum')->patchJson('/api/v1/me', [
        'name' => 'Updated Name',
        'timezone' => 'America/New_York',
    ]);
    $patchRes->assertStatus(200)
        ->assertJson([
            'data' => [
                'name' => 'Updated Name',
                'timezone' => 'America/New_York',
            ],
        ]);

    // POST /me/avatar
    $file = UploadedFile::fake()->image('avatar.jpg', 512, 512);
    $avatarRes = $this->actingAs($user, 'sanctum')->postJson('/api/v1/me/avatar', [
        'avatar' => $file,
    ]);
    $avatarRes->assertStatus(200)
        ->assertJsonStructure(['data' => ['avatar_url']]);

    // POST /me/password
    $pwdRes = $this->actingAs($user, 'sanctum')->postJson('/api/v1/me/password', [
        'current_password' => 'CurrentPassword1',
        'password' => 'BrandNewPassword8',
        'password_confirmation' => 'BrandNewPassword8',
    ]);
    $pwdRes->assertStatus(200);
    expect(Hash::check('BrandNewPassword8', $user->fresh()->password))->toBeTrue();
});

test('email change sends code to new address and confirms change', function () {
    Notification::fake();

    $user = User::create([
        'name' => 'Email Changer',
        'email' => 'old@example.com',
        'password' => Hash::make('Password123'),
    ]);

    // 1. Request change
    $reqRes = $this->actingAs($user, 'sanctum')->postJson('/api/v1/me/email', [
        'email' => 'new@example.com',
        'password' => 'Password123',
    ]);
    $reqRes->assertStatus(200);

    $code = EmailCode::where('email', 'new@example.com')->where('purpose', 'change_email')->first();
    expect($code)->not->toBeNull();
    $code->update(['code_hash' => Hash::make('112233')]);

    // 2. Confirm change
    $confirmRes = $this->actingAs($user, 'sanctum')->postJson('/api/v1/me/email/confirm', [
        'code' => '112233',
    ]);

    $confirmRes->assertStatus(200)
        ->assertJson(['data' => ['email' => 'new@example.com']]);

    expect($user->fresh()->email)->toBe('new@example.com');
});

test('disconnect provider only allowed if user still has password or another provider', function () {
    $userWithoutPassword = User::create([
        'name' => 'OAuth Only User',
        'email' => 'oauth@example.com',
        'password' => null,
    ]);

    AuthProvider::create([
        'user_id' => $userWithoutPassword->id,
        'provider' => 'apple',
        'provider_id' => 'apple-sub-1',
    ]);

    // Cannot disconnect the only login method
    $failRes = $this->actingAs($userWithoutPassword, 'sanctum')->deleteJson('/api/v1/me/providers/apple');
    $failRes->assertStatus(422);

    // Once a password or second provider is added, disconnecting is allowed
    $userWithoutPassword->update(['password' => Hash::make('Password123')]);
    $okRes = $this->actingAs($userWithoutPassword, 'sanctum')->deleteJson('/api/v1/me/providers/apple');
    $okRes->assertStatus(200);
    expect($userWithoutPassword->authProviders()->count())->toBe(0);
});

test('data export queues ExportUserDataJob', function () {
    Queue::fake();

    $user = User::create([
        'name' => 'Exporter',
        'email' => 'export@example.com',
        'password' => Hash::make('Password123'),
    ]);

    $response = $this->actingAs($user, 'sanctum')->postJson('/api/v1/me/export');

    $response->assertStatus(200);
    Queue::assertPushed(ExportUserDataJob::class, function ($job) use ($user) {
        return $job->user->id === $user->id;
    });
});

test('delete account cancels posts, revokes tokens, soft deletes user and returns store subscription flag', function () {
    $user = User::create([
        'name' => 'Deleter',
        'email' => 'delete@example.com',
        'password' => Hash::make('Password123'),
    ]);

    $user->createToken('Device 1');
    $user->createToken('Device 2');

    $asset = Asset::create([
        'uuid' => (string) Str::uuid(),
        'user_id' => $user->id,
        'kind' => 'clip',
        'disk' => 'local',
        'path' => 'clips/clip_1.mp4',
        'mime' => 'video/mp4',
        'size_bytes' => 1048576,
        'duration' => 30.0,
    ]);

    $job = ProcessingJob::create([
        'user_id' => $user->id,
        'type' => 'split',
        'queue' => 'media',
        'status' => 'completed',
        'progress' => 100,
    ]);

    $split = Split::create([
        'job_id' => $job->id,
        'user_id' => $user->id,
        'source_asset_id' => $asset->id,
        'mode' => 'fixed',
        'clip_length' => 30,
    ]);

    $clip = Clip::create([
        'user_id' => $user->id,
        'split_id' => $split->id,
        'asset_id' => $asset->id,
        'clip_index' => 1,
        'start_time' => 0.0,
        'end_time' => 30.0,
        'duration' => 30.0,
    ]);

    $socialAccount = SocialAccount::create([
        'user_id' => $user->id,
        'platform' => 'tiktok',
        'external_account_id' => 'tt_123',
        'display_name' => 'Creator TikTok',
        'access_token' => 'token_secret',
    ]);

    ScheduledPost::create([
        'user_id' => $user->id,
        'clip_id' => $clip->id,
        'social_account_id' => $socialAccount->id,
        'status' => 'scheduled',
        'scheduled_for' => now()->addDay(),
    ]);

    Subscription::create([
        'user_id' => $user->id,
        'plan_id' => 1,
        'gateway' => 'app_store',
        'gateway_reference' => 'rc_sub_123',
        'source' => 'app_store',
        'status' => 'active',
        'amount' => 19.99,
        'current_period_end' => now()->addMonth(),
    ]);

    $response = $this->actingAs($user, 'sanctum')->deleteJson('/api/v1/me', [
        'confirm' => 'DELETE',
    ]);

    $response->assertStatus(200)
        ->assertJson([
            'meta' => [
                'store_subscription_active' => true,
            ],
        ]);

    expect($user->tokens()->count())->toBe(0)
        ->and($user->scheduledPosts()->where('status', 'cancelled')->count())->toBe(1)
        ->and(User::find($user->id))->toBeNull()
        ->and(User::withTrashed()->find($user->id))->not->toBeNull();
});

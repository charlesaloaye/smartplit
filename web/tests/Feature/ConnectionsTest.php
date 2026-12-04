<?php

namespace Tests\Feature;

use App\Models\PlatformSetting;
use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ConnectionsTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create(['status' => 'active']);

        // Seed platform settings
        $platforms = ['tiktok', 'youtube', 'instagram', 'facebook', 'x', 'snapchat', 'pinterest', 'linkedin', 'threads', 'reddit', 'vimeo'];
        foreach ($platforms as $p) {
            PlatformSetting::create([
                'platform' => $p,
                'downloads_enabled' => true,
                'posting_enabled' => true,
                'live_enabled' => true,
            ]);
        }
    }

    public function test_user_can_list_all_11_platforms(): void
    {
        $response = $this->actingAs($this->user)->getJson('/api/connections');

        $response->assertStatus(200);
        $platforms = $response->json('platforms');
        $this->assertCount(11, $platforms);
    }

    public function test_user_can_connect_platform_account(): void
    {
        $response = $this->actingAs($this->user)->postJson('/api/connections/tiktok/callback', [
            'display_name' => '@testcreator',
            'external_account_id' => 'tiktok_12345',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('social_accounts', [
            'user_id' => $this->user->id,
            'platform' => 'tiktok',
            'display_name' => '@testcreator',
            'status' => 'connected',
        ]);
    }

    public function test_user_can_disconnect_account(): void
    {
        SocialAccount::create([
            'user_id' => $this->user->id,
            'platform' => 'instagram',
            'external_account_id' => 'ig_123',
            'display_name' => '@test.ng',
            'access_token' => 'secret_token',
            'status' => 'connected',
        ]);

        $response = $this->actingAs($this->user)->postJson('/api/connections/instagram/disconnect');

        $response->assertStatus(200);
        $this->assertDatabaseMissing('social_accounts', [
            'user_id' => $this->user->id,
            'platform' => 'instagram',
        ]);
    }

    public function test_reconnecting_sends_the_user_to_sign_in_again(): void
    {
        config(['services.youtube.client_id' => 'google-id', 'services.youtube.client_secret' => 'google-secret']);

        SocialAccount::create([
            'user_id' => $this->user->id,
            'platform' => 'youtube',
            'external_account_id' => 'yt_123',
            'display_name' => 'Test Channel',
            'access_token' => 'secret_token',
            'status' => 'needs_reconnect',
        ]);

        $response = $this->actingAs($this->user)->postJson('/api/connections/youtube/reconnect');

        $response->assertStatus(200);
        $this->assertStringStartsWith('https://accounts.google.com/o/oauth2/v2/auth?', $response->json('authorization_url'));

        // Still needs reconnecting until the person finishes signing in.
        $this->assertDatabaseHas('social_accounts', [
            'user_id' => $this->user->id,
            'platform' => 'youtube',
            'status' => 'needs_reconnect',
        ]);
    }
}

<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AiVoiceoverTest extends TestCase
{
    use RefreshDatabase;

    protected User $freeUser;

    protected User $proUser;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('local');

        $freePlan = Plan::create([
            'name' => 'Free',
            'slug' => 'free',
            'downloads_per_day' => 5,
            'processing_minutes_per_month' => 30,
            'ai_minutes_per_month' => 5,
        ]);

        $proPlan = Plan::create([
            'name' => 'Premium',
            'slug' => 'premium',
            'downloads_per_day' => 100,
            'processing_minutes_per_month' => 300,
            'ai_minutes_per_month' => 120,
        ]);

        $this->freeUser = User::factory()->create([
            'plan_id' => $freePlan->id,
            'status' => 'active',
        ]);

        $this->proUser = User::factory()->create([
            'plan_id' => $proPlan->id,
            'status' => 'active',
        ]);
    }

    public function test_free_user_cannot_humanize_or_synthesize_voiceover(): void
    {
        $catalog = $this->actingAs($this->freeUser)->getJson('/api/voice/catalog');
        $catalog->assertStatus(200)
            ->assertJsonPath('is_pro_allowed', false);

        $humanize = $this->actingAs($this->freeUser)->postJson('/api/voice/humanize', [
            'text' => 'This is a test script for voiceover.',
        ]);
        $humanize->assertStatus(403)
            ->assertJsonPath('code', 'AI_VOICE_PRO_REQUIRED');

        $synth = $this->actingAs($this->freeUser)->postJson('/api/voice/synthesize', [
            'text' => 'This is a test script for voiceover.',
        ]);
        $synth->assertStatus(403)
            ->assertJsonPath('code', 'AI_VOICE_SYNTHESIS_FAILED');
    }

    public function test_pro_user_can_humanize_script_with_vocal_tags(): void
    {
        $response = $this->actingAs($this->proUser)->postJson('/api/voice/humanize', [
            'text' => 'Everyone misses the real secret in the first five seconds of this clip.',
            'style' => 'dramatic_hook',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'message',
                'original_text',
                'humanized_text',
                'style',
                'notes',
            ]);

        $humanized = $response->json('humanized_text');
        $this->assertStringContainsString('<short pause>', $humanized);
    }

    public function test_pro_user_can_design_custom_voice_persona_and_synthesize_gemini_tts(): void
    {
        config(['services.gemini.api_key' => 'test-gemini-key']);

        // Create a valid minimal WAV header + PCM payload for fake response
        $fakeWav = pack('a4Va4a4VvvVVvva4V', 'RIFF', 44, 'WAVE', 'fmt ', 16, 1, 1, 24000, 48000, 2, 16, 'data', 300)
            .str_repeat("\0", 300);
        $fakeWavB64 = base64_encode($fakeWav);

        Http::fake([
            'generativelanguage.googleapis.com/v1beta/voices*' => Http::response([
                'id' => 'voice_designed_99',
                'sample_audio' => [
                    'mime_type' => 'audio/wav',
                    'data' => $fakeWavB64,
                ],
            ], 200),
            'generativelanguage.googleapis.com/v1beta/interactions*' => Http::response([
                'id' => 'inter_tts_1',
                'status' => 'completed',
                'output_audio' => [
                    'mime_type' => 'audio/wav',
                    'data' => $fakeWavB64,
                ],
            ], 200),
        ]);

        $designRes = $this->actingAs($this->proUser)->postJson('/api/voice/design', [
            'display_name' => 'Tunde Storyteller',
            'gender' => 'male',
            'language_code' => 'en-NG',
            'prompt' => 'A warm, charismatic creator in his late 20s with a relaxed conversational cadence.',
        ]);

        $designRes->assertStatus(201)
            ->assertJsonPath('voice.id', 'voice_designed_99');

        $synthRes = $this->actingAs($this->proUser)->postJson('/api/voice/synthesize', [
            'text' => '<breath> Wait <short pause> watch what happens right here!',
            'voice' => 'voice_designed_99',
            'style' => 'dramatic_hook',
            'title' => 'Opening Hook',
        ]);

        $synthRes->assertStatus(200)
            ->assertJsonPath('provider', 'gemini-3.8-flash-tts')
            ->assertJsonStructure([
                'message',
                'asset' => ['id', 'uuid', 'kind'],
                'audio_url',
                'download_url',
                'duration',
            ]);
    }
}

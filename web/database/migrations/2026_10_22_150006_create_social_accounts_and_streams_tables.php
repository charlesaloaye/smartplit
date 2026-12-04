<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('social_accounts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('platform'); // tiktok, instagram, youtube, facebook, x, snapchat, pinterest, linkedin, threads, reddit, vimeo
            $table->string('external_account_id');
            $table->string('display_name');
            $table->string('account_type')->nullable(); // personal, creator, business, channel, page
            $table->text('access_token'); // encrypted
            $table->text('refresh_token')->nullable(); // encrypted
            $table->timestamp('token_expires_at')->nullable();
            $table->json('scopes')->nullable();
            $table->boolean('can_post')->default(true);
            $table->string('live_status')->default('unknown'); // allowed, needs_permission, pending, ineligible, unknown
            $table->text('live_reason')->nullable();
            $table->timestamp('live_checked_at')->nullable();
            $table->string('status')->default('connected'); // connected, needs_reconnect
            $table->timestamps();

            $table->unique(['user_id', 'platform', 'external_account_id']);
        });

        Schema::create('stream_destinations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('server_url');
            $table->text('stream_key'); // encrypted
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stream_destinations');
        Schema::dropIfExists('social_accounts');
    }
};

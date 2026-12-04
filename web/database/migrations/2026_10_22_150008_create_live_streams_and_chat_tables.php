<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('live_streams', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->string('status')->default('ready'); // ready, live, ended, failed
            $table->string('scene')->nullable();
            $table->string('ingest_key')->unique();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('ended_at')->nullable();
            $table->foreignId('recording_asset_id')->nullable()->constrained('assets')->nullOnDelete();
            $table->boolean('clip_after')->default(true);
            $table->timestamps();
        });

        Schema::create('live_stream_targets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('live_stream_id')->constrained('live_streams')->cascadeOnDelete();
            $table->foreignId('social_account_id')->nullable()->constrained('social_accounts')->nullOnDelete();
            $table->foreignId('stream_destination_id')->nullable()->constrained('stream_destinations')->nullOnDelete();
            $table->string('broadcast_id')->nullable();
            $table->string('rtmp_url')->nullable();
            $table->integer('viewers')->default(0);
            $table->string('health')->default('good'); // good, warning, critical
            $table->text('error_message')->nullable();
            $table->timestamps();
        });

        Schema::create('live_chat_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('live_stream_id')->constrained('live_streams')->cascadeOnDelete();
            $table->string('platform'); // tiktok, youtube, twitch, custom
            $table->string('author');
            $table->text('body');
            $table->string('external_id')->nullable()->index();
            $table->timestamp('sent_at');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('live_chat_messages');
        Schema::dropIfExists('live_stream_targets');
        Schema::dropIfExists('live_streams');
    }
};

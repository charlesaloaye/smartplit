<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('splits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('job_id')->constrained('processing_jobs')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('source_asset_id')->constrained('assets')->cascadeOnDelete();
            $table->string('mode'); // fixed, smart
            $table->integer('clip_length')->nullable(); // seconds
            $table->boolean('snap_to_pause')->default(false);
            $table->boolean('keep_last_short')->default(true);
            $table->integer('min_len')->nullable(); // seconds
            $table->integer('max_len')->nullable(); // seconds
            $table->integer('max_clips')->nullable();
            $table->json('signals')->nullable(); // scene, silence, speech
            $table->string('frame')->default('original'); // original, 9_16, 1_1
            $table->string('format')->default('mp4_1080p'); // mp4_1080p, mp4_720p, webm_1080p
            $table->timestamps();
        });

        Schema::create('clips', function (Blueprint $table) {
            $table->id();
            $table->foreignId('split_id')->constrained('splits')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->integer('index')->default(1);
            $table->unsignedBigInteger('start_ms')->default(0);
            $table->unsignedBigInteger('end_ms')->default(0);
            $table->unsignedBigInteger('duration_ms')->default(0);
            $table->string('reason')->default('fixed'); // scene, pause, fixed
            $table->foreignId('asset_id')->nullable()->constrained('assets')->nullOnDelete();
            $table->foreignId('thumbnail_asset_id')->nullable()->constrained('assets')->nullOnDelete();
            $table->boolean('selected')->default(true);
            $table->string('title')->nullable();
            $table->json('hashtags')->nullable();
            $table->json('title_alternatives')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'selected']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('clips');
        Schema::dropIfExists('splits');
    }
};

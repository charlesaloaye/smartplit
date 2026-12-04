<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('source_clip_id')->nullable()->constrained('clips')->nullOnDelete();
            $table->foreignId('source_asset_id')->nullable()->constrained('assets')->nullOnDelete();
            $table->foreignId('recording_asset_id')->constrained('assets')->cascadeOnDelete();
            $table->string('layout')->default('stacked'); // stacked, bubble, side
            $table->string('bubble_corner')->default('bottom_right'); // top_right, top_left, bottom_right, bottom_left
            $table->integer('offset_ms')->default(0);
            $table->boolean('ducking')->default(true);
            $table->boolean('face_centre')->default(false);
            $table->boolean('background_removed')->default(false);
            $table->foreignId('output_asset_id')->nullable()->constrained('assets')->nullOnDelete();
            $table->foreignId('job_id')->nullable()->constrained('processing_jobs')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reactions');
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('media_sources', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->text('url');
            $table->string('platform'); // tiktok, instagram, youtube, etc.
            $table->string('external_id')->nullable()->index();
            $table->string('title')->nullable();
            $table->string('author')->nullable();
            $table->decimal('duration', 10, 2)->nullable();
            $table->integer('width')->nullable();
            $table->integer('height')->nullable();
            $table->decimal('fps', 6, 2)->nullable();
            $table->string('thumbnail_path')->nullable();
            $table->json('raw_formats')->nullable();
            $table->timestamp('inspected_at')->nullable();
            $table->timestamps();
        });

        Schema::create('assets', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('kind'); // download, upload, clip, reaction, recording, thumbnail
            $table->string('disk')->default('local'); // local, s3, r2
            $table->string('path');
            $table->string('mime')->nullable();
            $table->unsignedBigInteger('size_bytes')->default(0);
            $table->decimal('duration', 10, 2)->nullable();
            $table->integer('width')->nullable();
            $table->integer('height')->nullable();
            $table->string('checksum')->nullable();
            $table->timestamp('expires_at')->nullable()->index();
            $table->softDeletes();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assets');
        Schema::dropIfExists('media_sources');
    }
};

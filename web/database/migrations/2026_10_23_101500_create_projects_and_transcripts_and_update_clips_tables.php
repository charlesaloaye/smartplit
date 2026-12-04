<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('users') && ! Schema::hasColumn('users', 'is_new')) {
            Schema::table('users', function (Blueprint $table) {
                $table->boolean('is_new')->default(true)->after('timezone');
            });
        }

        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('ulid', 26)->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('type')->default('split'); // split, reaction, live
            $table->string('title');
            $table->string('source_type'); // download, upload, live_recording
            $table->string('source_id')->nullable();
            $table->string('source_platform')->nullable(); // tiktok, instagram, etc., or upload
            $table->string('source_path')->nullable();
            $table->double('source_duration_seconds', 8, 2)->nullable();
            $table->string('status')->default('working'); // draft, working, ready, failed
            $table->unsignedInteger('progress')->default(0);
            $table->string('stage')->default('preparing'); // preparing, listening, finding_highlights, framing, writing_titles, rendering, ready, failed
            $table->json('settings')->nullable();
            $table->unsignedInteger('clip_count')->default(0);
            $table->unsignedInteger('posted_count')->default(0);
            $table->string('thumbnail_key')->nullable();
            $table->text('error_message')->nullable();
            $table->string('idempotency_key')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['user_id', 'status']);
            $table->index(['user_id', 'type']);
            $table->index(['user_id', 'idempotency_key']);
        });

        Schema::create('transcripts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained('projects')->cascadeOnDelete();
            $table->string('language', 10)->default('en');
            $table->json('words')->nullable(); // [['word' => '...', 'start_ms' => 0, 'end_ms' => 500], ...]
            $table->longText('text');
            $table->timestamps();

            $table->index('project_id');
        });

        Schema::table('clips', function (Blueprint $table) {
            $table->string('ulid', 26)->nullable()->unique()->after('id');
            $table->foreignId('project_id')->nullable()->after('ulid')->constrained('projects')->cascadeOnDelete();
            $table->unsignedBigInteger('split_id')->nullable()->change();
            $table->double('score', 8, 2)->nullable()->default(0)->after('duration_ms');
            $table->string('title_source')->default('user')->after('title');
            $table->unsignedBigInteger('cover_ms')->nullable()->after('title_source');
            $table->string('caption_style')->nullable()->after('cover_ms');
            $table->string('aspect')->default('9:16')->after('caption_style');
            $table->json('crop')->nullable()->after('aspect');
            $table->string('render_status')->default('pending')->after('crop');
            $table->string('render_key')->nullable()->after('render_status');
            $table->string('thumbnail_key')->nullable()->after('render_key');

            $table->index(['project_id', 'index']);
        });
    }

    public function down(): void
    {
        Schema::table('clips', function (Blueprint $table) {
            $table->dropForeign(['project_id']);
            $table->dropIndex(['project_id', 'index']);
            $table->dropColumn([
                'ulid',
                'project_id',
                'score',
                'title_source',
                'cover_ms',
                'caption_style',
                'aspect',
                'crop',
                'render_status',
                'render_key',
                'thumbnail_key',
            ]);
        });

        Schema::dropIfExists('transcripts');
        Schema::dropIfExists('projects');

        if (Schema::hasTable('users') && Schema::hasColumn('users', 'is_new')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('is_new');
            });
        }
    }
};

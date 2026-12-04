<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reports', function (Blueprint $table) {
            $table->id();
            $table->string('type'); // copyright, abuse
            $table->string('reporter_name');
            $table->string('reporter_email');
            $table->text('url_or_user');
            $table->text('reason');
            $table->string('status')->default('new'); // new, in_review, resolved, rejected
            $table->text('decision')->nullable();
            $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();

            $table->index(['type', 'status']);
        });

        Schema::create('platform_settings', function (Blueprint $table) {
            $table->id();
            $table->string('platform')->unique(); // tiktok, instagram, youtube, facebook, x, snapchat, pinterest, linkedin, threads, reddit, vimeo
            $table->boolean('downloads_enabled')->default(true);
            $table->boolean('posting_enabled')->default(true);
            $table->boolean('live_enabled')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('platform_health_metrics', function (Blueprint $table) {
            $table->id();
            $table->string('platform');
            $table->string('capability'); // downloads, posting, live
            $table->unsignedInteger('success_count')->default(0);
            $table->unsignedInteger('failure_count')->default(0);
            $table->timestamp('window_start')->index();
            $table->timestamps();

            $table->index(['platform', 'capability', 'window_start'], 'phm_platform_cap_window_idx');
        });

        Schema::create('admin_notes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admin_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->text('note');
            $table->timestamps();
        });

        Schema::create('site_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->json('value');
            $table->string('description')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('site_settings');
        Schema::dropIfExists('admin_notes');
        Schema::dropIfExists('platform_health_metrics');
        Schema::dropIfExists('platform_settings');
        Schema::dropIfExists('reports');
    }
};

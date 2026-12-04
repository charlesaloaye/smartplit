<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('publish_batches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('status')->default('pending'); // pending, processing, completed, partially_failed
            $table->timestamps();
        });

        Schema::create('scheduled_posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('batch_id')->nullable()->constrained('publish_batches')->nullOnDelete();
            $table->foreignId('clip_id')->constrained('clips')->cascadeOnDelete();
            $table->foreignId('social_account_id')->constrained('social_accounts')->cascadeOnDelete();
            $table->text('caption')->nullable();
            $table->timestamp('scheduled_for')->index();
            $table->string('status')->default('scheduled'); // scheduled, posting, posted, sent_to_drafts, failed
            $table->string('platform_post_id')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamp('posted_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
        });

        Schema::create('auto_post_rules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->boolean('enabled')->default(false);
            $table->json('accounts')->nullable();
            $table->string('pace')->default('one_a_day'); // one_a_day, two_a_day, all_at_once
            $table->string('time_local')->default('10:00');
            $table->string('timezone')->default('UTC');
            $table->boolean('require_approval')->default(true);
            $table->boolean('only_selected')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('auto_post_rules');
        Schema::dropIfExists('scheduled_posts');
        Schema::dropIfExists('publish_batches');
    }
};

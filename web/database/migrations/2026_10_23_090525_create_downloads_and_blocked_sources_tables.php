<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('downloads', function (Blueprint $table) {
            $table->id();
            $table->string('ulid', 26)->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('platform');
            $table->text('source_url');
            $table->text('canonical_url')->nullable();
            $table->string('title')->nullable();
            $table->string('author')->nullable();
            $table->text('thumbnail_url')->nullable();
            $table->string('status')->default('queued'); // queued, downloading, processing, ready, failed
            $table->integer('progress')->default(0);
            $table->string('format')->nullable();
            $table->unsignedBigInteger('size_bytes')->nullable();
            $table->decimal('duration', 10, 2)->nullable();
            $table->string('storage_key')->nullable();
            $table->string('error_reason')->nullable();
            $table->boolean('save_to_library')->default(true);
            $table->string('idempotency_key')->nullable()->index();
            $table->foreignId('asset_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['user_id', 'status']);
        });

        Schema::create('blocked_sources', function (Blueprint $table) {
            $table->id();
            $table->string('platform')->nullable();
            $table->string('url_pattern')->nullable()->index();
            $table->string('canonical_url')->nullable()->index();
            $table->string('account_identifier')->nullable()->index();
            $table->string('reason')->default('takedown');
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('blocked_sources');
        Schema::dropIfExists('downloads');
    }
};

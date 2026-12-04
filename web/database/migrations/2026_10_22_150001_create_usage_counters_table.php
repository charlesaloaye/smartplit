<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('usage_counters', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('metric'); // downloads, processing_minutes, ai_minutes, storage_bytes
            $table->date('period_start'); // daily for downloads, monthly for processing/ai
            $table->decimal('value', 12, 2)->default(0);
            $table->timestamps();

            $table->unique(['user_id', 'metric', 'period_start']);
            $table->index(['user_id', 'metric']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('usage_counters');
    }
};

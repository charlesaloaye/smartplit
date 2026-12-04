<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cost_ledgers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('category'); // ai_titles, ai_transcription, processing, live
            $table->decimal('units', 12, 4); // minutes, tokens, gigabytes
            $table->decimal('unit_cost', 12, 6);
            $table->decimal('amount', 10, 4);
            $table->foreignId('job_id')->nullable()->constrained('processing_jobs')->nullOnDelete();
            $table->json('details')->nullable();
            $table->timestamps();

            $table->index(['category', 'created_at']);
            $table->index(['user_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cost_ledgers');
    }
};

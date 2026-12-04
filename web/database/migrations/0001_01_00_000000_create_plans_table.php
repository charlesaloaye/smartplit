<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('plans', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->boolean('is_active')->default(true);
            $table->integer('downloads_per_day')->default(3);
            $table->unsignedBigInteger('max_file_size_bytes')->default(209715200); // 200MB default
            $table->integer('processing_minutes_per_month')->default(60);
            $table->integer('ai_minutes_per_month')->default(15);
            $table->integer('clip_retention_days')->default(7);
            $table->integer('temp_file_retention_hours')->default(24);
            $table->integer('connected_accounts_limit')->default(1);
            $table->boolean('scheduling_allowed')->default(false);
            $table->boolean('background_removal_allowed')->default(false);
            $table->boolean('reaction_watermark')->default(true);
            $table->integer('max_live_stream_hours')->default(1);
            $table->decimal('price', 10, 2)->default(0.00);
            $table->string('currency', 3)->default('USD');
            $table->string('billing_period')->default('monthly'); // monthly, yearly
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('plans');
    }
};

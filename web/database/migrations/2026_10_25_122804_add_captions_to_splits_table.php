<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('splits', function (Blueprint $table) {
            $table->boolean('auto_captions')->default(false)->after('add_watermark');
            $table->json('captions')->nullable()->after('auto_captions');
        });
    }

    public function down(): void
    {
        Schema::table('splits', function (Blueprint $table) {
            $table->dropColumn(['auto_captions', 'captions']);
        });
    }
};

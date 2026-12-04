<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('splits', function (Blueprint $table) {
            $table->json('logo_regions')->nullable()->after('format');
            $table->timestamp('rights_confirmed_at')->nullable()->after('logo_regions');
            $table->boolean('add_watermark')->default(false)->after('rights_confirmed_at');
        });
    }

    public function down(): void
    {
        Schema::table('splits', function (Blueprint $table) {
            $table->dropColumn(['logo_regions', 'rights_confirmed_at', 'add_watermark']);
        });
    }
};

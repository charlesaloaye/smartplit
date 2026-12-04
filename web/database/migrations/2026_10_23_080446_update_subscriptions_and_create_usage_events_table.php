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
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->foreignId('plan_id')->nullable()->change();
            $table->string('gateway')->nullable()->change();
            $table->string('gateway_reference')->nullable()->change();
            $table->decimal('amount', 10, 2)->nullable()->change();

            if (! Schema::hasColumn('subscriptions', 'product')) {
                $table->string('product')->nullable()->after('source');
            }
            if (! Schema::hasColumn('subscriptions', 'current_period_end')) {
                $table->timestamp('current_period_end')->nullable()->after('period');
            }
            if (! Schema::hasColumn('subscriptions', 'cancel_at_period_end')) {
                $table->boolean('cancel_at_period_end')->default(false)->after('current_period_end');
            }
            if (! Schema::hasColumn('subscriptions', 'external_id')) {
                $table->string('external_id')->nullable()->index()->after('cancel_at_period_end');
            }
            if (! Schema::hasColumn('subscriptions', 'manage_url')) {
                $table->text('manage_url')->nullable()->after('external_id');
            }
            if (! Schema::hasColumn('subscriptions', 'original_purchase_date')) {
                $table->timestamp('original_purchase_date')->nullable()->after('manage_url');
            }
        });

        Schema::create('usage_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('metric'); // processing_seconds, downloads, storage_bytes, posts_scheduled, live_destinations
            $table->decimal('amount', 12, 2)->default(0);
            $table->unsignedBigInteger('project_id')->nullable();
            $table->string('reference_id')->nullable()->index();
            $table->string('status')->default('settled'); // reserved, settled, refunded
            $table->timestamp('occurred_at')->index();
            $table->timestamps();

            $table->index(['user_id', 'metric', 'occurred_at']);
        });

        Schema::create('webhook_events', function (Blueprint $table) {
            $table->id();
            $table->string('gateway'); // stripe, paystack, revenuecat
            $table->string('event_id');
            $table->string('event_type')->nullable();
            $table->json('payload')->nullable();
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();

            $table->unique(['gateway', 'event_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('webhook_events');
        Schema::dropIfExists('usage_events');

        Schema::table('subscriptions', function (Blueprint $table) {
            $table->dropColumn([
                'product',
                'current_period_end',
                'cancel_at_period_end',
                'external_id',
                'manage_url',
                'original_purchase_date',
            ]);
        });
    }
};

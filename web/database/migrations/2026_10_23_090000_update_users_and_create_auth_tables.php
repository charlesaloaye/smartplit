<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'ulid')) {
                $table->string('ulid', 26)->nullable()->unique()->after('id');
            }
            if (! Schema::hasColumn('users', 'timezone')) {
                $table->string('timezone', 64)->default('UTC')->after('avatar_url');
            }
            if (! Schema::hasColumn('users', 'deleted_at')) {
                $table->softDeletes()->after('updated_at');
            }

            $table->string('password')->nullable()->change();
        });

        if (! Schema::hasTable('email_codes')) {
            Schema::create('email_codes', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
                $table->string('email')->index();
                $table->string('purpose'); // verify_email, reset_password, change_email
                $table->string('code_hash');
                $table->unsignedTinyInteger('attempts')->default(0);
                $table->timestamp('expires_at');
                $table->timestamps();
            });
        }

        if (Schema::hasTable('subscriptions')) {
            Schema::table('subscriptions', function (Blueprint $table) {
                if (! Schema::hasColumn('subscriptions', 'source')) {
                    $table->string('source')->nullable()->after('plan_id');
                }
            });
        }

        if (! Schema::hasTable('auth_providers')) {
            Schema::create('auth_providers', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('provider'); // apple, google
                $table->string('provider_id'); // subject / sub
                $table->string('email')->nullable();
                $table->timestamps();

                $table->unique(['provider', 'provider_id']);
                $table->index(['user_id', 'provider']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('auth_providers');
        Schema::dropIfExists('email_codes');

        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'deleted_at')) {
                $table->dropSoftDeletes();
            }
            if (Schema::hasColumn('users', 'timezone')) {
                $table->dropColumn('timezone');
            }
            if (Schema::hasColumn('users', 'ulid')) {
                $table->dropColumn('ulid');
            }
        });
    }
};

<?php

namespace App\Providers;

use App\Links\InspectorInterface;
use App\Links\YtDlpInspector;
use App\Models\SiteSetting;
use App\Services\Auth\SocialTokenVerifier;
use App\Services\Auth\SocialTokenVerifierInterface;
use App\Services\Media\MediaExtractorInterface;
use App\Services\Media\YtDlpExtractor;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(MediaExtractorInterface::class, YtDlpExtractor::class);
        $this->app->bind(SocialTokenVerifierInterface::class, SocialTokenVerifier::class);
        $this->app->bind(InspectorInterface::class, YtDlpInspector::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('auth', function (Request $request) {
            return Limit::perMinute(10)->by($request->ip());
        });

        RateLimiter::for('links.inspect', function (Request $request) {
            return Limit::perMinute(30)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('inspect', function (Request $request) {
            return Limit::perMinute(30)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('uploads', function (Request $request) {
            return Limit::perMinute(10)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('reports', function (Request $request) {
            return Limit::perHour(5)->by($request->ip());
        });

        try {
            $settings = SiteSetting::getAll();

            if (filter_var($settings['contact_email'] ?? null, FILTER_VALIDATE_EMAIL)) {
                config(['mail.from.address' => $settings['contact_email']]);
            }
            if (! empty($settings['company_name']) && ! str_starts_with((string) $settings['company_name'], '[')) {
                config(['mail.from.name' => $settings['company_name']]);
            }
            if (! empty($settings['password_reset_expiry_minutes'])) {
                config(['auth.passwords.users.expire' => (int) $settings['password_reset_expiry_minutes']]);
            }
        } catch (\Throwable) {
            // Ignore during migrations or initial bootstrap
        }
    }
}

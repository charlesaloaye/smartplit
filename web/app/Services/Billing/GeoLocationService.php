<?php

namespace App\Services\Billing;

use Illuminate\Http\Request;

class GeoLocationService
{
    /**
     * ISO 3166-1 alpha-2 country codes for all 54 African nations and territories.
     *
     * @var array<int, string>
     */
    public const AFRICAN_COUNTRIES = [
        'DZ', 'AO', 'BJ', 'BW', 'BF', 'BI', 'CV', 'CM', 'CF', 'TD',
        'KM', 'CD', 'CG', 'CI', 'DJ', 'EG', 'GQ', 'ER', 'SZ', 'ET',
        'GA', 'GM', 'GH', 'GN', 'GW', 'KE', 'LS', 'LR', 'LY', 'MG',
        'MW', 'ML', 'MR', 'MU', 'MA', 'MZ', 'NA', 'NE', 'NG', 'RW',
        'ST', 'SN', 'SC', 'SL', 'SO', 'ZA', 'SS', 'SD', 'TZ', 'TG',
        'TN', 'UG', 'ZM', 'ZW',
    ];

    /**
     * Detect country code from the HTTP request headers, inputs, or timezone.
     */
    public function detectCountry(Request $request): ?string
    {
        // 1. Explicit query or input parameter (useful for testing or frontend selection)
        $explicit = $request->input('country') ?? $request->header('X-Country-Code');
        if (is_string($explicit) && $explicit !== '') {
            return strtoupper(trim($explicit));
        }

        // 2. Cloudflare IP Country header (sent in production behind Cloudflare)
        $cfCountry = $request->header('CF-IPCountry');
        if (is_string($cfCountry) && $cfCountry !== '' && strtoupper($cfCountry) !== 'XX') {
            return strtoupper(trim($cfCountry));
        }

        // 3. AWS CloudFront country header
        $cfViewer = $request->header('CloudFront-Viewer-Country');
        if (is_string($cfViewer) && $cfViewer !== '') {
            return strtoupper(trim($cfViewer));
        }

        // 4. Fastly / standard geo headers
        $geoCountry = $request->header('X-Geo-Country') ?? $request->header('X-Forwarded-Country');
        if (is_string($geoCountry) && $geoCountry !== '') {
            return strtoupper(trim($geoCountry));
        }

        // 5. Timezone header or query parameter (e.g. Africa/Lagos, Africa/Accra, Africa/Johannesburg)
        $timezone = $request->header('X-Timezone') ?? $request->input('timezone');
        if (is_string($timezone) && str_starts_with(trim($timezone), 'Africa/')) {
            return $this->guessCountryFromAfricanTimezone(trim($timezone));
        }

        return null;
    }

    /**
     * Determine if the user's detected location is in Africa.
     */
    public function isAfricanLocation(Request $request): bool
    {
        $country = $this->detectCountry($request);
        if ($country !== null && in_array($country, self::AFRICAN_COUNTRIES, true)) {
            return true;
        }

        // Also check if timezone starts with Africa/
        $timezone = $request->header('X-Timezone') ?? $request->input('timezone');
        if (! empty($timezone) && is_string($timezone) && str_starts_with(trim($timezone), 'Africa/')) {
            return true;
        }

        // Also check if African currency is requested
        $currency = $request->input('currency');
        if (is_string($currency) && in_array(strtoupper(trim($currency)), ['NGN', 'GHS', 'KES', 'ZAR'], true)) {
            return true;
        }

        return false;
    }

    /**
     * Determine which gateway to use based strictly on whether the location is Africa.
     *
     * Only use Paystack if the user's location is Africa; otherwise use Stripe.
     */
    public function resolveGateway(Request $request, ?string $requestedGateway = null): string
    {
        $isAfrica = $this->isAfricanLocation($request);

        // If location is Africa, route to Paystack
        if ($isAfrica) {
            return 'paystack';
        }

        // If location is NOT Africa, only use Stripe
        return 'stripe';
    }

    /**
     * Guess country code from common African timezones.
     */
    protected function guessCountryFromAfricanTimezone(string $timezone): string
    {
        return match ($timezone) {
            'Africa/Lagos' => 'NG',
            'Africa/Accra' => 'GH',
            'Africa/Nairobi' => 'KE',
            'Africa/Johannesburg' => 'ZA',
            'Africa/Cairo' => 'EG',
            'Africa/Casablanca' => 'MA',
            'Africa/Kigali' => 'RW',
            'Africa/Kampala' => 'UG',
            'Africa/Dar_es_Salaam' => 'TZ',
            'Africa/Abidjan' => 'CI',
            'Africa/Dakar' => 'SN',
            default => 'NG',
        };
    }
}

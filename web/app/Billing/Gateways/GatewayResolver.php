<?php

namespace App\Billing\Gateways;

use App\Models\User;
use Illuminate\Http\Request;

class GatewayResolver
{
    /**
     * List of African country ISO 2-letter codes for Paystack routing.
     *
     * @var array<int, string>
     */
    protected const AFRICAN_COUNTRIES = [
        'NG', 'GH', 'KE', 'ZA', 'EG', 'RW', 'CI', 'SN', 'TZ', 'UG',
        'CM', 'MA', 'DZ', 'ET', 'ZM', 'ZW', 'MW', 'MZ', 'BW', 'NA',
    ];

    public function __construct(
        protected PaystackGateway $paystackGateway,
        protected StripeGateway $stripeGateway
    ) {}

    /**
     * Resolve payment gateway for user and request.
     */
    public function resolve(?User $user = null, ?Request $request = null, ?string $override = null): PaymentGateway
    {
        if ($override) {
            return match (strtolower($override)) {
                'paystack' => $this->paystackGateway,
                'stripe' => $this->stripeGateway,
                default => $this->stripeGateway,
            };
        }

        if ($request && $request->has('gateway')) {
            $gw = strtolower((string) $request->input('gateway'));
            if ($gw === 'paystack') {
                return $this->paystackGateway;
            }
            if ($gw === 'stripe') {
                return $this->stripeGateway;
            }
        }

        // Determine country from headers or user profile or IP
        $country = $this->detectCountry($user, $request);

        if ($country && in_array(strtoupper($country), self::AFRICAN_COUNTRIES, true)) {
            return $this->paystackGateway;
        }

        return $this->stripeGateway;
    }

    protected function detectCountry(?User $user = null, ?Request $request = null): ?string
    {
        if ($request) {
            $headerCountry = $request->header('CF-IPCountry')
                ?: $request->header('X-Country')
                ?: $request->header('X-App-Country');

            if ($headerCountry) {
                return $headerCountry;
            }
        }

        if ($user && property_exists($user, 'country') && ! empty($user->country)) {
            return (string) $user->country;
        }

        return null;
    }
}

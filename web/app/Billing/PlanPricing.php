<?php

namespace App\Billing;

use App\Models\SiteSetting;

/**
 * Premium prices as set by the admin in Settings > Pricing.
 */
class PlanPricing
{
    public static function monthly(): float
    {
        return round((float) SiteSetting::get('price_pro_monthly', 0), 2);
    }

    public static function annualDiscountPercent(): int
    {
        return max(0, min(100, (int) SiteSetting::get('annual_discount_percent', 0)));
    }

    /**
     * Total charged once a year: twelve months less the annual discount.
     */
    public static function yearly(): float
    {
        return round(static::monthly() * 12 * (1 - static::annualDiscountPercent() / 100), 2);
    }

    /**
     * @param  string  $period  month, monthly, year or yearly
     */
    public static function amountFor(string $period): float
    {
        return in_array($period, ['year', 'yearly'], true) ? static::yearly() : static::monthly();
    }

    /**
     * Fake checkout links are only allowed on local and test machines.
     */
    public static function abortUnlessSimulatedCheckoutAllowed(): void
    {
        if (! app()->environment('local', 'testing')) {
            abort(503, 'Payments are not set up yet. Please try again later.');
        }
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Billing\Gateways\PaystackGateway;
use App\Billing\Gateways\StripeGateway;
use App\Http\Controllers\Controller;
use App\Services\Billing\BillingService;
use App\Services\Billing\GeoLocationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BillingController extends Controller
{
    public function __construct(
        protected BillingService $billingService,
        protected GeoLocationService $geoService,
    ) {}

    /**
     * Get available plans and features.
     */
    public function plans(): JsonResponse
    {
        $plans = $this->billingService->getPlans();

        return response()->json([
            'plans' => $plans,
        ]);
    }

    /**
     * Get detected location and recommended gateway (Paystack for Africa, Stripe elsewhere).
     */
    public function gateway(Request $request): JsonResponse
    {
        $isAfrica = $this->geoService->isAfricanLocation($request);
        $gateway = $this->geoService->resolveGateway($request);
        $country = $this->geoService->detectCountry($request);

        return response()->json([
            'gateway' => $gateway,
            'is_africa' => $isAfrica,
            'country' => $country,
        ]);
    }

    /**
     * Get user's current subscription and recent payments.
     */
    public function subscription(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $subscription = $user->activeSubscription;
        $payments = $user->payments()->latest()->limit(10)->get();

        return response()->json([
            'plan' => [
                'id' => $user->plan?->id,
                'name' => $user->plan?->name ?? 'Free',
                'slug' => $user->plan?->slug ?? 'free',
                'price' => $user->plan?->price ?? 0,
            ],
            'subscription' => $subscription,
            'payments' => $payments,
            'is_premium' => $user->isPremium(),
        ]);
    }

    /**
     * Initiate checkout session for upgrade.
     * Enforces Paystack if location is Africa; otherwise routes to Stripe.
     */
    public function checkout(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $validated = $request->validate([
            'gateway' => 'nullable|string|in:auto,stripe,paystack',
            'period' => 'nullable|string|in:monthly,yearly',
            'currency' => 'nullable|string|in:USD,NGN,GHS,KES,ZAR',
            'country' => 'nullable|string|size:2',
            'timezone' => 'nullable|string|max:64',
            'success_url' => 'nullable|url',
            'cancel_url' => 'nullable|url',
        ]);

        // Strictly enforce: Paystack ONLY if user location is Africa; otherwise Stripe
        $gateway = $this->geoService->resolveGateway($request, $validated['gateway'] ?? null);

        $period = $validated['period'] ?? 'monthly';
        $currency = $validated['currency'] ?? null;
        $session = $this->billingService->createCheckoutSession(
            $user,
            $gateway,
            $period,
            $validated['success_url'] ?? null,
            $validated['cancel_url'] ?? null,
            $currency
        );

        return response()->json($session);
    }

    /**
     * Get customer portal URL to manage payment methods or invoices.
     */
    public function portal(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $returnUrl = $request->input('return_url');
        $session = $this->billingService->createCustomerPortalSession($user, $returnUrl);

        return response()->json($session);
    }

    /**
     * Cancel active subscription.
     */
    public function cancel(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $subscription = $this->billingService->cancelSubscription($user);

        return response()->json([
            'message' => 'Subscription cancelled successfully. You will retain access until the end of the billing period.',
            'subscription' => $subscription,
        ]);
    }

    /**
     * Stripe webhook handler.
     */
    public function stripeWebhook(Request $request, StripeGateway $gateway): JsonResponse
    {
        $payload = $request->all();
        $sigHeader = $request->header('Stripe-Signature');

        if (! $gateway->verifyWebhookSignature($request->getContent(), (string) $sigHeader)) {
            return $this->invalidSignature();
        }

        $result = $this->billingService->handleStripeWebhook($payload, $sigHeader);

        return response()->json($result);
    }

    /**
     * Paystack webhook handler.
     */
    public function paystackWebhook(Request $request, PaystackGateway $gateway): JsonResponse
    {
        $payload = $request->all();
        $signature = $request->header('x-paystack-signature');

        if (! $gateway->verifyWebhookSignature($request->getContent(), (string) $signature)) {
            return $this->invalidSignature();
        }

        $result = $this->billingService->handlePaystackWebhook($payload, $signature);

        return response()->json($result);
    }

    protected function invalidSignature(): JsonResponse
    {
        return response()->json([
            'message' => 'Invalid webhook signature.',
            'code' => 'INVALID_SIGNATURE',
            'errors' => (object) [],
        ], 400);
    }
}

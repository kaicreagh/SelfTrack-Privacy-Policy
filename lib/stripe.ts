import Stripe from 'stripe';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder', {
  apiVersion: '2025-02-24.acacia',
});

export const PLANS = {
  free: {
    name: 'Free Trial',
    price: 0,
    priceId: null,
    pageLimit: 10,
    dayLimit: 14,
    description: '10 pages, 14 days, card required',
  },
  indie: {
    name: 'Indie',
    price: 15,
    priceId: process.env.STRIPE_INDIE_PRICE_ID || '',
    pageLimit: 500,
    dayLimit: null,
    description: 'Up to 500 pages per month',
  },
  pro: {
    name: 'Pro',
    price: 45,
    priceId: process.env.STRIPE_PRO_PRICE_ID || '',
    pageLimit: null,
    dayLimit: null,
    description: 'Unlimited pages, priority processing',
  },
} as const;

export type PlanTier = keyof typeof PLANS;

export async function createCheckoutSession(
  userId: string,
  email: string,
  tier: 'indie' | 'pro',
  customerId?: string
): Promise<string> {
  const plan = PLANS[tier];
  if (!plan.priceId) throw new Error(`No price ID for ${tier}`);

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    customer: customerId,
    customer_email: customerId ? undefined : email,
    line_items: [{ price: plan.priceId, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing?success=1`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing?canceled=1`,
    metadata: { userId, tier },
    subscription_data: { metadata: { userId, tier } },
  });

  return session.url!;
}

export async function createPortalSession(customerId: string): Promise<string> {
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing`,
  });
  return session.url;
}

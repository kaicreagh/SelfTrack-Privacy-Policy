'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';

const PLANS = [
  {
    tier: 'free',
    name: 'Free Trial',
    price: '$0',
    note: '14 days · card required',
    features: ['10 pages max', 'All 6 categories', 'Excel export', 'PDF export'],
    cta: 'Current plan',
    highlight: false,
  },
  {
    tier: 'indie',
    name: 'Indie',
    price: '$15',
    note: 'per month',
    features: ['500 pages/month', 'All 6 categories', 'Excel + PDF export', 'Email support'],
    cta: 'Upgrade to Indie',
    highlight: true,
  },
  {
    tier: 'pro',
    name: 'Pro',
    price: '$45',
    note: 'per month',
    features: ['Unlimited pages', 'All 6 categories', 'Excel + PDF export', 'Priority processing', 'Priority support'],
    cta: 'Upgrade to Pro',
    highlight: false,
  },
] as const;

function BillingContent() {
  const router = useRouter();
  const params = useSearchParams();
  const [currentTier, setCurrentTier] = useState('free');
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    fetch('/api/auth/me').then((r) => r.json()).then((data) => {
      if (data.error) { router.push('/login'); return; }
      setCurrentTier(data.subscription?.tier || 'free');
      setLoading(false);
    });

    if (params.get('success') === '1') setToast('Subscription activated! Welcome to the team.');
    if (params.get('canceled') === '1') setToast('Checkout canceled.');
  }, [router, params]);

  async function upgrade(tier: 'indie' | 'pro') {
    setUpgrading(tier);
    try {
      const res = await fetch('/api/billing/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } finally {
      setUpgrading(null);
    }
  }

  async function openPortal() {
    const res = await fetch('/api/billing/portal', { method: 'POST' });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-[#00D4D4] animate-pulse">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <nav className="border-b border-white/10 px-6 py-4">
        <div className="mx-auto max-w-6xl flex items-center justify-between">
          <div className="flex items-center gap-3 text-sm">
            <Link href="/dashboard" className="text-white/50 hover:text-white transition-colors">Dashboard</Link>
            <span className="text-white/20">/</span>
            <span>Billing</span>
          </div>
          {currentTier !== 'free' && (
            <button onClick={openPortal} className="text-sm text-[#00D4D4] hover:underline">
              Manage subscription
            </button>
          )}
        </div>
      </nav>

      <main className="mx-auto max-w-5xl px-6 py-12">
        {toast && (
          <div className="mb-8 rounded-xl border border-[#00D4D4]/30 bg-[#00D4D4]/10 px-6 py-4 text-sm text-[#00D4D4]">
            {toast}
          </div>
        )}

        <div className="mb-10 text-center">
          <h1 className="text-4xl font-bold mb-3">Billing</h1>
          <p className="text-white/50">
            You're on the <span className="text-white font-medium capitalize">{currentTier}</span> plan.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-6">
          {PLANS.map((plan) => {
            const isCurrent = currentTier === plan.tier;
            return (
              <div
                key={plan.tier}
                className={`rounded-2xl border p-8 flex flex-col ${
                  isCurrent
                    ? 'border-[#00D4D4] bg-[#00D4D4]/5'
                    : plan.highlight
                    ? 'border-white/20 bg-white/5'
                    : 'border-white/10 bg-white/5'
                }`}
              >
                {isCurrent && (
                  <div className="inline-block self-start rounded-full bg-[#00D4D4] px-3 py-1 text-xs font-bold text-black mb-4">
                    Current plan
                  </div>
                )}
                <h2 className="text-xl font-bold mb-1">{plan.name}</h2>
                <div className="mb-1">
                  <span className="text-3xl font-bold">{plan.price}</span>
                  <span className="text-white/40 ml-2 text-sm">{plan.note}</span>
                </div>
                <ul className="mt-6 mb-8 flex-1 space-y-2.5">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-white/70">
                      <span className="text-[#00D4D4] flex-shrink-0 mt-0.5">✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
                {!isCurrent && plan.tier !== 'free' && (
                  <button
                    onClick={() => upgrade(plan.tier as 'indie' | 'pro')}
                    disabled={upgrading === plan.tier}
                    className="rounded-lg bg-[#00D4D4] py-3 text-sm font-semibold text-black hover:bg-[#00bfbf] disabled:opacity-50 transition-colors"
                  >
                    {upgrading === plan.tier ? 'Redirecting...' : plan.cta}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

export default function BillingPage() {
  return (
    <Suspense>
      <BillingContent />
    </Suspense>
  );
}

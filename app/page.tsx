'use client';

import Link from 'next/link';

const features = [
  { icon: '📄', title: 'Upload your PDF', desc: "Drop in any screenplay PDF. We pull the text out automatically." },
  { icon: '🤖', title: 'AI does the heavy lifting', desc: "Claude reads every scene and tags characters, props, costumes, SFX, and more." },
  { icon: '✏️', title: 'Edit what you need', desc: "Add, remove, or recategorize elements right in the browser. No spreadsheet juggling." },
  { icon: '📊', title: 'Export and go', desc: "Download a highlighted PDF or a full Excel breakdown sheet, production-ready." },
];

const plans = [
  {
    name: 'Free Trial',
    price: '$0',
    note: '14 days, card required',
    features: ['10 pages max', 'All 6 element categories', 'Excel export', 'PDF export'],
    cta: 'Start free trial',
    href: '/register',
    highlight: false,
  },
  {
    name: 'Indie',
    price: '$15',
    note: 'per month',
    features: ['500 pages/month', 'All 6 element categories', 'Excel export', 'PDF export', 'Email support'],
    cta: 'Get Indie',
    href: '/register?plan=indie',
    highlight: true,
  },
  {
    name: 'Pro',
    price: '$45',
    note: 'per month',
    features: ['Unlimited pages', 'All 6 element categories', 'Excel + PDF export', 'Priority processing', 'Priority support'],
    cta: 'Get Pro',
    href: '/register?plan=pro',
    highlight: false,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Nav */}
      <nav className="border-b border-white/10 px-6 py-4">
        <div className="mx-auto max-w-6xl flex items-center justify-between">
          <span className="text-xl font-bold text-[#00D4D4]">ScriptKai</span>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm text-white/70 hover:text-white transition-colors">
              Log in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-[#00D4D4] px-4 py-2 text-sm font-semibold text-black hover:bg-[#00bfbf] transition-colors"
            >
              Get started free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 py-24 text-center">
        <div className="inline-block rounded-full border border-[#00D4D4]/30 bg-[#00D4D4]/10 px-4 py-1.5 text-sm text-[#00D4D4] mb-8">
          AI-powered script breakdown
        </div>
        <h1 className="text-5xl sm:text-7xl font-bold tracking-tight mb-6 leading-tight">
          Break down your script<br />
          <span className="text-[#00D4D4]">in minutes, not days.</span>
        </h1>
        <p className="text-xl text-white/60 max-w-2xl mx-auto mb-10">
          Upload a screenplay PDF. ScriptKai reads every scene, tags your characters, props, costumes, SFX, and more — then hands you an export-ready breakdown sheet.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/register"
            className="w-full sm:w-auto rounded-xl bg-[#00D4D4] px-8 py-4 text-lg font-semibold text-black hover:bg-[#00bfbf] transition-colors"
          >
            Try it free — 10 pages
          </Link>
          <Link
            href="#how-it-works"
            className="w-full sm:w-auto rounded-xl border border-white/20 px-8 py-4 text-lg text-white/70 hover:text-white hover:border-white/40 transition-colors"
          >
            See how it works
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-3xl font-bold text-center mb-4">How it works</h2>
        <p className="text-white/60 text-center mb-14">Four steps, zero spreadsheet math.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f, i) => (
            <div key={i} className="rounded-xl border border-white/10 bg-white/5 p-6 hover:border-[#00D4D4]/40 transition-colors">
              <div className="text-3xl mb-4">{f.icon}</div>
              <h3 className="font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-white/60">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-6 py-20 border-t border-white/10">
        <h2 className="text-3xl font-bold text-center mb-4">Everything your breakdown needs</h2>
        <p className="text-white/60 text-center mb-14">Six color-coded categories, automatically extracted.</p>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { label: 'Characters', color: '#FF6B6B' },
            { label: 'Props', color: '#FFD93D' },
            { label: 'Set Decoration', color: '#6BCB77' },
            { label: 'Special Effects', color: '#FF9F43' },
            { label: 'Makeup', color: '#C77DFF' },
            { label: 'Costumes', color: '#4ECDC4' },
          ].map((cat) => (
            <div
              key={cat.label}
              className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 px-4 py-3"
            >
              <span className="h-3 w-3 rounded-full flex-shrink-0" style={{ background: cat.color }} />
              <span className="text-sm font-medium">{cat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-6 py-20 border-t border-white/10">
        <h2 className="text-3xl font-bold text-center mb-4">Simple pricing</h2>
        <p className="text-white/60 text-center mb-14">Start free, upgrade when you're ready.</p>
        <div className="grid sm:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-xl border p-8 flex flex-col ${
                plan.highlight
                  ? 'border-[#00D4D4] bg-[#00D4D4]/5'
                  : 'border-white/10 bg-white/5'
              }`}
            >
              {plan.highlight && (
                <div className="inline-block self-start rounded-full bg-[#00D4D4] px-3 py-1 text-xs font-bold text-black mb-4">
                  Most popular
                </div>
              )}
              <h3 className="text-xl font-bold mb-1">{plan.name}</h3>
              <div className="mb-1">
                <span className="text-4xl font-bold">{plan.price}</span>
                <span className="text-white/50 ml-2 text-sm">{plan.note}</span>
              </div>
              <ul className="mt-6 mb-8 flex-1 space-y-3">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-white/70">
                    <span className="text-[#00D4D4] mt-0.5 flex-shrink-0">✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href={plan.href}
                className={`rounded-lg px-6 py-3 text-center text-sm font-semibold transition-colors ${
                  plan.highlight
                    ? 'bg-[#00D4D4] text-black hover:bg-[#00bfbf]'
                    : 'border border-white/20 text-white hover:border-white/40'
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 px-6 py-10 text-center text-sm text-white/40">
        <p>© {new Date().getFullYear()} ScriptKai. Built for filmmakers.</p>
      </footer>
    </div>
  );
}

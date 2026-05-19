# ScriptKai

AI-powered script breakdown for film pre-production. Upload a screenplay PDF, get a color-coded breakdown of characters, props, set decoration, SFX, makeup, and costumes — exported as Excel or highlighted PDF.

## Tech Stack

- **Next.js 14** (App Router, TypeScript)
- **Tailwind CSS** — black/cyan brand
- **Prisma + SQLite** (Postgres-ready for prod)
- **Custom JWT auth** with email OTP (MFA)
- **Anthropic SDK** — `claude-sonnet-4-20250514`
- **pdf-parse** for text extraction, **pdf-lib** for PDF export
- **exceljs** for breakdown sheet exports
- **Stripe** for subscriptions (test mode)

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Where to get it |
|---|---|
| `JWT_SECRET` | `openssl rand -base64 32` |
| `ANTHROPIC_API_KEY` | [console.anthropic.com](https://console.anthropic.com) |
| `SMTP_*` | [ethereal.email](https://ethereal.email) for dev; Resend/Postmark for prod |
| `STRIPE_SECRET_KEY` | [dashboard.stripe.com](https://dashboard.stripe.com) → Developers → API keys |
| `STRIPE_WEBHOOK_SECRET` | `stripe listen --forward-to localhost:3000/api/billing/webhook` |
| `STRIPE_INDIE_PRICE_ID` | Create a $15/mo recurring price in Stripe dashboard |
| `STRIPE_PRO_PRICE_ID` | Create a $45/mo recurring price in Stripe dashboard |

### 3. Set up the database

```bash
npm run db:push      # Apply schema to SQLite
npm run db:seed      # Create demo user + sample project
```

Demo credentials after seeding:
- **Email:** `demo@scriptkai.com`
- **Password:** `demo1234`
- OTP codes are logged to console in dev mode — no real email needed.

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 5. Stripe webhook (for billing to work locally)

Install the Stripe CLI, then in a separate terminal:

```bash
stripe listen --forward-to localhost:3000/api/billing/webhook
```

Copy the webhook secret it prints and put it in `STRIPE_WEBHOOK_SECRET`.

## Deploying to Vercel

1. Push to GitHub
2. Import repo in [vercel.com](https://vercel.com)
3. Add all env vars from `.env.example` in the Vercel dashboard
4. Switch `DATABASE_URL` to a Postgres connection string (e.g. [Neon](https://neon.tech) or [Supabase](https://supabase.com)) and update `schema.prisma` provider to `postgresql`
5. Add a `postinstall` script: `"postinstall": "prisma generate && prisma db push"`

## Subscription Tiers

| Tier | Price | Pages |
|---|---|---|
| Free Trial | $0 (card required) | 10 pages, 14 days |
| Indie | $15/mo | 500 pages/month |
| Pro | $45/mo | Unlimited |

## Project Structure

```
app/
  page.tsx              Landing page
  login/                Email + password login
  register/             Sign up + NDA acceptance
  verify/               6-digit OTP verification
  dashboard/            Project list
  projects/[id]/        Upload scripts
  projects/[id]/breakdown/  Breakdown editor + export
  billing/              Subscription management
  api/                  All API routes

lib/
  auth.ts               JWT sessions, rate limiting, lockout
  email.ts              OTP generation + SMTP sending
  anthropic.ts          Scene parsing + Claude extraction
  pdf.ts                PDF text extraction + highlighted export
  excel.ts              Excel breakdown export
  stripe.ts             Checkout + portal sessions
  prisma.ts             Prisma client singleton

prisma/
  schema.prisma         Data model
  seed.ts               Demo data
```

## Element Categories

| Category | Color |
|---|---|
| Characters | Red `#FF6B6B` |
| Props | Yellow `#FFD93D` |
| Set Decoration | Green `#6BCB77` |
| Special Effects | Orange `#FF9F43` |
| Makeup | Purple `#C77DFF` |
| Costumes | Teal `#4ECDC4` |

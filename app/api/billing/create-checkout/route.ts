import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/lib/auth';
import { createCheckoutSession } from '@/lib/stripe';

const schema = z.object({ tier: z.enum(['indie', 'pro']) });

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: unknown;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid tier' }, { status: 400 });

  const sub = await prisma.subscription.findUnique({ where: { userId: session.userId } });
  const url = await createCheckoutSession(
    session.userId,
    session.email,
    parsed.data.tier,
    sub?.stripeCustomerId || undefined
  );

  return NextResponse.json({ url });
}

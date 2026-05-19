import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { createAndSendOtp } from '@/lib/email';
import { checkRateLimit, recordFailedLogin, resetFailedLogins, isLocked } from '@/lib/auth';

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'unknown';
  if (!checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000)) {
    return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 400 });
  }

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email } });

  // Generic error to prevent email enumeration
  if (!user) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }

  if (isLocked(user)) {
    return NextResponse.json(
      { error: 'Account locked due to too many failed attempts. Try again in 15 minutes.' },
      { status: 423 }
    );
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    await recordFailedLogin(user.id);
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }

  if (!user.emailVerified) {
    await createAndSendOtp(user.id, email, 'verify_email');
    return NextResponse.json(
      { requiresVerification: true, userId: user.id, message: 'Please verify your email first. We sent a new code.' },
      { status: 403 }
    );
  }

  await resetFailedLogins(user.id);
  await createAndSendOtp(user.id, email, 'login_mfa');

  return NextResponse.json({ requiresMfa: true, userId: user.id, message: 'Check your email for a login code' });
}

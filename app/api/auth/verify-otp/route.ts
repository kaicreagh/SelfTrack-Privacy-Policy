import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyOtp } from '@/lib/email';
import { createSession, setSessionCookie, checkRateLimit } from '@/lib/auth';

const schema = z.object({
  userId: z.string(),
  code: z.string().length(6),
  purpose: z.enum(['verify_email', 'login_mfa']),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'unknown';
  if (!checkRateLimit(`otp:${ip}`, 10, 5 * 60 * 1000)) {
    return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const { userId, code, purpose } = parsed.data;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const valid = await verifyOtp(userId, code, purpose);
  if (!valid) return NextResponse.json({ error: 'Invalid or expired code' }, { status: 400 });

  if (purpose === 'verify_email') {
    await prisma.user.update({ where: { id: userId }, data: { emailVerified: true } });
  }

  const token = await createSession({ userId: user.id, email: user.email, name: user.name });
  const response = NextResponse.json({ message: 'Verified' });
  // We can't call setSessionCookie directly in a route handler without the cookies() API
  // Use response cookies instead
  response.cookies.set('sk_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  });
  return response;
}

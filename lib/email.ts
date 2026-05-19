import nodemailer from 'nodemailer';
import { prisma } from './prisma';

const OTP_EXPIRY_MINUTES = 10;

function getTransport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.ethereal.email',
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function createAndSendOtp(
  userId: string,
  email: string,
  purpose: 'verify_email' | 'login_mfa'
): Promise<void> {
  const code = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  // Invalidate existing OTPs for same purpose
  await prisma.otpCode.updateMany({
    where: { userId, purpose, used: false },
    data: { used: true },
  });

  await prisma.otpCode.create({
    data: { userId, code, purpose, expiresAt },
  });

  const subject =
    purpose === 'verify_email' ? 'Verify your ScriptKai account' : 'Your ScriptKai login code';
  const text =
    purpose === 'verify_email'
      ? `Your ScriptKai verification code is: ${code}\n\nIt expires in ${OTP_EXPIRY_MINUTES} minutes.`
      : `Your ScriptKai login code is: ${code}\n\nIt expires in ${OTP_EXPIRY_MINUTES} minutes.`;

  if (process.env.NODE_ENV === 'development') {
    console.log(`[OTP] ${email} — ${purpose}: ${code}`);
  }

  try {
    const transporter = getTransport();
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'ScriptKai <noreply@scriptkai.com>',
      to: email,
      subject,
      text,
      html: `<div style="font-family:sans-serif;background:#000;color:#fff;padding:32px;border-radius:8px;max-width:480px">
        <h2 style="color:#00D4D4;margin-top:0">ScriptKai</h2>
        <p>${purpose === 'verify_email' ? 'Verify your account' : 'Your login code'}</p>
        <div style="background:#111;border:1px solid #00D4D4;border-radius:8px;padding:24px;text-align:center;margin:24px 0">
          <span style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#00D4D4">${code}</span>
        </div>
        <p style="color:#888;font-size:14px">Expires in ${OTP_EXPIRY_MINUTES} minutes. Don't share this code.</p>
      </div>`,
    });
  } catch (err) {
    console.error('[Email] Failed to send OTP:', err);
    // In dev, we log the code above so don't throw
    if (process.env.NODE_ENV !== 'development') throw err;
  }
}

export async function verifyOtp(
  userId: string,
  code: string,
  purpose: 'verify_email' | 'login_mfa'
): Promise<boolean> {
  const otp = await prisma.otpCode.findFirst({
    where: { userId, code, purpose, used: false },
  });

  if (!otp) return false;
  if (otp.expiresAt < new Date()) return false;

  await prisma.otpCode.update({ where: { id: otp.id }, data: { used: true } });
  return true;
}

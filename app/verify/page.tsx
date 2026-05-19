'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function VerifyForm() {
  const router = useRouter();
  const params = useSearchParams();
  const userId = params.get('userId') || '';
  const purpose = (params.get('purpose') || 'login_mfa') as 'verify_email' | 'login_mfa';

  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  const code = digits.join('');

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  function handleDigit(index: number, value: string) {
    const clean = value.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = clean;
    setDigits(next);

    if (clean && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (text.length === 6) {
      setDigits(text.split(''));
      inputs.current[5]?.focus();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (code.length !== 6) return;
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, code, purpose }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Invalid code');
        setDigits(['', '', '', '', '', '']);
        inputs.current[0]?.focus();
        return;
      }

      router.push('/dashboard');
    } catch {
      setError('Network error. Try again.');
    } finally {
      setLoading(false);
    }
  }

  const heading = purpose === 'verify_email' ? 'Verify your email' : 'Check your email';
  const subtext =
    purpose === 'verify_email'
      ? "We sent a 6-digit code to verify your account."
      : "We sent a 6-digit login code to your email.";

  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="text-2xl font-bold text-[#00D4D4]">ScriptKai</Link>
          <h1 className="mt-4 text-2xl font-bold">{heading}</h1>
          <p className="mt-2 text-white/50 text-sm">{subtext}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex justify-center gap-3">
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => { inputs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  onChange={(e) => handleDigit(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  onPaste={handlePaste}
                  className="w-12 h-14 rounded-xl border border-white/10 bg-white/5 text-center text-2xl font-bold text-white focus:border-[#00D4D4] focus:outline-none transition-colors"
                />
              ))}
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400 text-center">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full rounded-lg bg-[#00D4D4] py-3 font-semibold text-black hover:bg-[#00bfbf] disabled:opacity-50 transition-colors"
            >
              {loading ? 'Verifying...' : 'Verify code'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-white/50">
            Didn't get a code?{' '}
            <Link href="/login" className="text-[#00D4D4] hover:underline">Try again</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense>
      <VerifyForm />
    </Suspense>
  );
}

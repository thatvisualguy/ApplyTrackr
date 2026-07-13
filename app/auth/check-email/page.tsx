'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { authClient } from '@/lib/auth/client';
import { Mail, Check, ShieldAlert } from 'lucide-react';
import Link from 'next/link';

function CheckEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || 'your email';

  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleResend = async () => {
    if (!searchParams.get('email')) return;
    setIsResending(true);
    setError(null);
    setResendSuccess(false);

    const { error: authError } = await authClient.forgetPassword.emailOtp({
      email,
    });

    setIsResending(false);
    if (authError) {
      setError(authError.message || 'Failed to resend the reset link.');
    } else {
      setResendSuccess(true);
    }
  };

  return (
    <div className="w-full flex flex-col items-center text-center">
      {/* Envelope Graphic with checkmark */}
      <div className="relative w-20 h-20 mb-6 flex items-center justify-center">
        <div className="absolute inset-0 bg-emerald-50 rounded-full scale-110 opacity-70"></div>
        <div className="relative z-10 w-14 h-11 bg-white rounded-lg border-2 border-emerald-600 shadow-sm flex items-center justify-center text-emerald-600">
          <Mail className="w-6 h-6 stroke-[1.8]" />
          <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-emerald-600 text-white rounded-full flex items-center justify-center border-2 border-white shadow">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </div>
        </div>
      </div>

      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 font-sans">Check your email</h1>
      <p className="text-sm text-zinc-500 mt-2.5 leading-relaxed max-w-[280px]">
        We&apos;ve sent a 6-digit password reset verification code to <strong className="text-zinc-800 font-semibold">{email}</strong>
      </p>

      {/* Enter Code Button */}
      <Link
        href={`/auth/reset-password?email=${encodeURIComponent(email)}`}
        className="w-full mt-6 h-10 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-semibold rounded-lg text-sm transition-all flex items-center justify-center shadow-md shadow-emerald-600/10"
      >
        Enter Verification Code
      </Link>

      {/* Resend Link Section */}
      <div className="mt-6 text-xs text-zinc-500">
        Didn&apos;t receive the email?{' '}
        <button
          onClick={handleResend}
          disabled={isResending}
          className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline disabled:opacity-50"
        >
          {isResending ? 'Sending...' : 'Resend email'}
        </button>
      </div>

      {resendSuccess && (
        <p className="text-xs font-semibold text-emerald-600 mt-2">New code sent successfully!</p>
      )}

      {error && (
        <div className="mt-4 p-2 bg-rose-50 border border-rose-100 rounded-lg text-[11px] text-rose-600 flex items-start gap-2">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Back to Sign In Link */}
      <div className="mt-6">
        <Link
          href="/auth/signin"
          className="text-xs font-semibold text-zinc-500 hover:text-zinc-800 transition-colors"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  );
}

export default function CheckEmailPage() {
  return (
    <Suspense fallback={
      <div className="w-full flex flex-col items-center justify-center py-10">
        <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    }>
      <CheckEmailContent />
    </Suspense>
  );
}

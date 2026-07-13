'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth/client';
import { Mail, ShieldAlert } from 'lucide-react';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsLoading(true);
    setError(null);

    const { error: authError } = await authClient.forgetPassword.emailOtp({
      email,
    });

    if (authError) {
      setIsLoading(false);
      setError(authError.message || 'Failed to send reset link. Please try again.');
    } else {
      router.push(`/auth/check-email?email=${encodeURIComponent(email)}`);
    }
  };

  return (
    <div className="w-full flex flex-col">
      {error && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-lg text-xs text-rose-600 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="mb-8 text-center lg:text-left">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">No worries!</h1>
        <p className="text-sm text-zinc-500 mt-2">
          Enter your email and we&apos;ll send you instructions to reset your password.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Email Address */}
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">
            Email
          </label>
          <div className="relative">
            <input
              id="email"
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              className="h-10 pl-3 pr-10 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all disabled:bg-zinc-50 disabled:text-zinc-400"
            />
            <Mail className="absolute right-3.5 top-3 w-4 h-4 text-zinc-400 pointer-events-none" />
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading || !email}
          className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-medium rounded-lg text-sm transition-all flex items-center justify-center shadow-md shadow-emerald-600/10 disabled:opacity-50 disabled:pointer-events-none"
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            'Send Reset Link'
          )}
        </button>

        {/* Form Footer */}
        <div className="text-center pt-6">
          <Link
            href="/auth/signin"
            className="text-xs font-semibold text-zinc-500 hover:text-zinc-800 transition-colors"
          >
            Back to sign in
          </Link>
        </div>
      </form>
    </div>
  );
}

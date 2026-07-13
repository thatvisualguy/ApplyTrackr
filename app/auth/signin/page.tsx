'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth/client';
import { Mail, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import Link from 'next/link';

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setIsLoading(true);
    setError(null);

    const { error: authError } = await authClient.signIn.email({
      email,
      password,
      rememberMe,
    });

    if (authError) {
      setIsLoading(false);
      setError(authError.message || 'The email or password you entered is incorrect.');
    } else {
      router.push('/dashboard');
      router.refresh();
    }
  };

  const handleOAuth = async (provider: 'google' | 'microsoft') => {
    setIsLoading(true);
    setError(null);
    try {
      await authClient.signIn.social({
        provider,
        callbackURL: '/dashboard',
      });
    } catch (err: unknown) {
      setIsLoading(false);
      const message = err instanceof Error ? err.message : 'An error occurred during social sign-in.';
      setError(message);
    }
  };

  return (
    <div className="w-full flex flex-col">
      {error ? (
        /* Login Unsuccessful Error State Screen */
        <div className="flex flex-col items-center text-center py-4">
          <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mb-5 shadow-inner">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-semibold text-zinc-900 tracking-tight">Login unsuccessful!</h2>
          <p className="text-sm text-zinc-500 mt-2.5 leading-relaxed max-w-[280px]">
            The email or password you entered is incorrect. Please check your credentials and try again.
          </p>
          <button
            onClick={() => setError(null)}
            className="w-full mt-6 h-10 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-medium rounded-lg text-sm transition-all flex items-center justify-center shadow-md shadow-emerald-600/10"
          >
            Try Again
          </button>
        </div>
      ) : (
        /* Standard Sign-In Form */
        <>
          <div className="mb-8 text-center lg:text-left">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Welcome back!</h1>
            <p className="text-sm text-zinc-500 mt-2">
              Sign in to continue tracking your job search progress.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Address */}
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">
                Email address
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

            {/* Password */}
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="h-10 pl-3 pr-10 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all disabled:bg-zinc-50 disabled:text-zinc-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                  className="absolute right-3.5 top-3 text-zinc-400 hover:text-zinc-600 focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 font-medium text-zinc-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={isLoading}
                  className="w-4 h-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                Remember me
              </label>
              <Link
                href="/auth/forgot-password"
                className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !email || !password}
              className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-medium rounded-lg text-sm transition-all flex items-center justify-center shadow-md shadow-emerald-600/10 disabled:opacity-50 disabled:pointer-events-none"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Sign in'
              )}
            </button>

            {/* Social Divider */}
            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-zinc-100"></div>
              <span className="flex-shrink mx-4 text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
                or continue with
              </span>
              <div className="flex-grow border-t border-zinc-100"></div>
            </div>

            {/* Social OAuth Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleOAuth('google')}
                disabled={isLoading}
                className="h-10 border border-zinc-200 hover:border-zinc-300 active:scale-[0.98] rounded-lg text-sm font-semibold text-zinc-700 bg-white flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:pointer-events-none"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M5.266 9.765A7.077 7.077 0 0 1 12 4.909c1.69 0 3.218.6 4.418 1.582L19.91 3C17.782 1.145 15.055 0 12 0 7.355 0 3.39 2.673 1.482 6.564l3.784 3.201z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.273c0-.818-.073-1.609-.209-2.373H12v4.5h6.455c-.277 1.482-1.114 2.736-2.373 3.582l3.682 2.855c2.155-1.991 3.4-4.918 3.4-8.564z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.266 14.235A7.086 7.086 0 0 1 4.909 12c0-.79.136-1.545.357-2.235L1.482 6.564A11.934 11.934 0 0 0 0 12c0 1.92.455 3.736 1.264 5.355l4.002-3.12z"
                  />
                  <path
                    fill="#34A853"
                    d="M16.082 17.718C14.936 18.5 13.555 19.09 12 19.09a7.077 7.077 0 0 1-6.734-4.855L1.264 17.355C3.173 21.282 7.236 24 12 24c3.09 0 5.864-1.018 7.827-2.782l-3.745-3.5z"
                  />
                </svg>
                Google
              </button>

              <button
                type="button"
                onClick={() => handleOAuth('microsoft')}
                disabled={isLoading}
                className="h-10 border border-zinc-200 hover:border-zinc-300 active:scale-[0.98] rounded-lg text-sm font-semibold text-zinc-700 bg-white flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:pointer-events-none"
              >
                <svg className="w-4 h-4" viewBox="0 0 23 23">
                  <rect x="0" y="0" width="11" height="11" fill="#F25022" />
                  <rect x="12" y="0" width="11" height="11" fill="#7FBA00" />
                  <rect x="0" y="12" width="11" height="11" fill="#00A1F1" />
                  <rect x="12" y="12" width="11" height="11" fill="#FFB900" />
                </svg>
                Microsoft
              </button>
            </div>

            {/* Form Footer */}
            <div className="text-center text-xs text-zinc-500 pt-4">
              Don&apos;t have an account?{' '}
              <Link href="/auth/signup" className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline">
                Sign up
              </Link>
            </div>
          </form>
        </>
      )}
    </div>
  );
}

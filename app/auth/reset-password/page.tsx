'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { authClient } from '@/lib/auth/client';
import { Eye, EyeOff, ShieldCheck, ShieldAlert, Check, Circle } from 'lucide-react';
import Link from 'next/link';

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';

  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  // Password rules validation
  const hasMinLength = password.length >= 8;
  const hasNumber = /\d/.test(password);
  const hasUppercase = /[A-Z]/.test(password);
  const isPasswordValid = hasMinLength && hasNumber && hasUppercase;
  const isFormValid = isPasswordValid && password === confirmPassword && email && otp.length === 6;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    setIsLoading(true);
    setError(null);

    const { error: authError } = await authClient.emailOtp.resetPassword({
      email,
      otp,
      password,
    });

    setIsLoading(false);
    if (authError) {
      setError(authError.message || 'Failed to reset password. The code may be incorrect or expired.');
    } else {
      setIsSuccess(true);
    }
  };

  if (!email) {
    return (
      <div className="w-full flex flex-col items-center text-center py-4">
        <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mb-5 shadow-inner">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-semibold text-zinc-900 tracking-tight">Invalid Reset Request</h2>
        <p className="text-sm text-zinc-500 mt-2.5 leading-relaxed max-w-[280px]">
          No email address was provided. Please request a verification code from the forgot password page.
        </p>
        <Link
          href="/auth/forgot-password"
          className="w-full mt-6 h-10 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-medium rounded-lg text-sm transition-all flex items-center justify-center shadow-md shadow-emerald-600/10"
        >
          Request Code
        </Link>
      </div>
    );
  }

  if (isSuccess) {
    return (
      /* Password Reset Successful Screen */
      <div className="w-full flex flex-col items-center text-center py-4">
        <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mb-5 shadow-inner">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-semibold text-zinc-900 tracking-tight">Password reset successful!</h2>
        <p className="text-sm text-zinc-500 mt-2.5 leading-relaxed max-w-[280px]">
          Your password has been updated successfully. You can now sign in with your new password.
        </p>
        <Link
          href="/auth/signin"
          className="w-full mt-6 h-10 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-medium rounded-lg text-sm transition-all flex items-center justify-center shadow-md shadow-emerald-600/10"
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col">
      {error && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-lg text-xs text-rose-600 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="mb-6 text-center lg:text-left">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 font-sans">Reset your password</h1>
        <p className="text-sm text-zinc-500 mt-2">
          We sent a code to <strong className="text-zinc-800 font-semibold">{email}</strong>. Enter it below to set your new password.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Verification Code */}
        <div className="space-y-1.5">
          <label htmlFor="otp" className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">
            Verification Code
          </label>
          <input
            id="otp"
            type="text"
            required
            maxLength={6}
            placeholder="0 0 0 0 0 0"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
            disabled={isLoading}
            className="h-10 px-3 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 tracking-[0.25em] font-mono text-center transition-all disabled:bg-zinc-50 disabled:text-zinc-400"
          />
        </div>

        {/* New Password */}
        <div className="space-y-1.5">
          <label htmlFor="password" className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">
            New password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              placeholder="Enter new password"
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
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Confirm Password */}
        <div className="space-y-1.5">
          <label htmlFor="confirmPassword" className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">
            Confirm password
          </label>
          <div className="relative">
            <input
              id="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              required
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isLoading}
              className="h-10 pl-3 pr-10 w-full border border-zinc-200 rounded-lg text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-50 transition-all disabled:bg-zinc-50 disabled:text-zinc-400"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              disabled={isLoading}
              className="absolute right-3.5 top-3 text-zinc-400 hover:text-zinc-600 focus:outline-none"
            >
              {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Password Strength Checklist */}
        <div className="space-y-1.5 pt-1 text-[11px] font-medium">
          <div className={`flex items-center gap-2 transition-colors duration-200 ${hasMinLength ? 'text-emerald-600' : 'text-zinc-400'}`}>
            {hasMinLength ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <Circle className="w-3.5 h-3.5 stroke-[2] scale-90" />}
            <span>At least 8 characters</span>
          </div>
          <div className={`flex items-center gap-2 transition-colors duration-200 ${hasNumber ? 'text-emerald-600' : 'text-zinc-400'}`}>
            {hasNumber ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <Circle className="w-3.5 h-3.5 stroke-[2] scale-90" />}
            <span>Includes a number</span>
          </div>
          <div className={`flex items-center gap-2 transition-colors duration-200 ${hasUppercase ? 'text-emerald-600' : 'text-zinc-400'}`}>
            {hasUppercase ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <Circle className="w-3.5 h-3.5 stroke-[2] scale-90" />}
            <span>Includes an uppercase letter</span>
          </div>
          {password && confirmPassword && password !== confirmPassword && (
            <p className="text-rose-500 mt-1 font-semibold text-[10.5px]">Passwords do not match</p>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading || !isFormValid}
          className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-medium rounded-lg text-sm transition-all flex items-center justify-center shadow-md shadow-emerald-600/10 disabled:opacity-50 disabled:pointer-events-none"
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            'Reset Password'
          )}
        </button>

        {/* Form Footer */}
        <div className="text-center pt-4">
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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="w-full flex flex-col items-center justify-center py-10">
        <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  );
}

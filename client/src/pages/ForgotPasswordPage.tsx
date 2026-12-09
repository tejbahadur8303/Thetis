import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ThetisLogo } from '@/components/ui/Logo';
import { apiRequest } from '@/services/api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    message: string;
    emailConfigured: boolean;
    devResetToken?: string;
  } | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest<{
        message: string;
        emailConfigured: boolean;
        devResetToken?: string;
      }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link to="/" aria-label="Thetis Home">
            <ThetisLogo />
          </Link>
          <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">Reset password</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Enter your account email to request a reset link.
          </p>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {result ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
              {result.message}
            </div>
            {!result.emailConfigured && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <p className="font-semibold">SMTP Email Not Configured</p>
                <p className="mt-1">
                  Configure SMTP_HOST, SMTP_USER, and SMTP_PASS in server/.env to send reset emails.
                </p>
                {result.devResetToken && (
                  <p className="mt-2">
                    Development reset link:{' '}
                    <Link
                      to={`/reset-password?token=${result.devResetToken}`}
                      className="font-semibold underline"
                    >
                      Open Reset Password Form
                    </Link>
                  </p>
                )}
              </div>
            )}
            <Link to="/login" className="block text-center text-sm font-medium text-brand-700 hover:underline">
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" className="w-full" isLoading={loading}>
              Request Password Reset
            </Button>
            <div className="text-center">
              <Link to="/login" className="text-sm text-slate-500 hover:text-slate-900">
                Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Sparkles, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';

export default function ForgotPassword() {
  const { resetPassword, isLoading, error, clearError } = useAuthStore();
  const [email, setEmail] = useState('');
  const [sentSuccess, setSentSuccess] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');
    clearError();

    if (!email.trim()) {
      setValidationError('Please enter your email address.');
      return;
    }

    const res = await resetPassword(email);
    if (res.success) {
      setSentSuccess(true);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center p-4 sm:p-6 relative">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[var(--accent-dim)] rounded-full blur-3xl pointer-events-none opacity-40" />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--accent)] mb-4 shadow-sm">
            <Sparkles size={22} />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Reset your password
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5">
            Enter your account email to receive a password reset link
          </p>
        </div>

        <Card elevated className="p-6 sm:p-8 backdrop-blur-md">
          {sentSuccess ? (
            <div className="text-center py-4">
              <div className="w-12 h-12 rounded-full bg-[var(--success-dim)] text-[var(--success)] flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={24} />
              </div>
              <h2 className="text-base font-semibold text-[var(--text-primary)] mb-1">
                Password reset link sent
              </h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-6">
                If an account exists for <span className="text-[var(--text-primary)] font-medium">{email}</span>, you will receive instructions to reset your password.
              </p>
              <Link to="/login">
                <Button fullWidth variant="secondary">
                  Back to Sign In
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {(validationError || error) && (
                <div className="p-3 bg-[var(--danger-dim)] border border-[rgba(248,113,113,0.2)] rounded-[var(--radius)] flex items-start gap-2.5 text-xs text-[var(--danger)]">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{validationError || error}</span>
                </div>
              )}

              <Input
                label="Account Email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoFocus
                autoComplete="email"
              />

              <Button
                type="submit"
                fullWidth
                size="lg"
                disabled={isLoading}
                className="mt-2"
              >
                {isLoading ? 'Sending link...' : 'Send Reset Link'}
              </Button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-[var(--border)] text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <ArrowLeft size={13} /> Back to Sign In
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

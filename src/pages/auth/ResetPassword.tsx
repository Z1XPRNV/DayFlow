import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Sparkles, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function ResetPassword() {
  const navigate = useNavigate();
  const { updatePassword, isLoading, error, clearError } = useAuthStore();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [validationError, setValidationError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');
    clearError();

    if (password.length < 6) {
      setValidationError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setValidationError('Passwords do not match.');
      return;
    }

    const res = await updatePassword(password);
    if (res.success) {
      setResetSuccess(true);
      setTimeout(() => {
        navigate('/', { replace: true });
      }, 1500);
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
            Set new password
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5">
            Choose a new secure password for your ZeninFlow account
          </p>
        </div>

        <Card elevated className="p-6 sm:p-8 backdrop-blur-md">
          {resetSuccess ? (
            <div className="text-center py-6">
              <div className="w-12 h-12 rounded-full bg-[var(--success-dim)] text-[var(--success)] flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={24} />
              </div>
              <h2 className="text-base font-semibold text-[var(--text-primary)] mb-1">
                Password updated successfully!
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Redirecting to your workspace...
              </p>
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
                label="New Password"
                type="password"
                placeholder="At least 6 characters"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoFocus
                autoComplete="new-password"
              />

              <Input
                label="Confirm New Password"
                type="password"
                placeholder="Repeat new password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
              />

              <Button
                type="submit"
                fullWidth
                size="lg"
                disabled={isLoading}
                className="mt-2"
              >
                {isLoading ? 'Updating...' : 'Update Password'}
                {!isLoading && <ArrowRight size={15} />}
              </Button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-[var(--border)] text-center">
            <Link
              to="/login"
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              Cancel and sign in
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

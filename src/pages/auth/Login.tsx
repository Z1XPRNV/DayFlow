import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Sparkles, ArrowRight, AlertCircle } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, isLoading, error, clearError } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [validationError, setValidationError] = useState('');

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');
    clearError();

    if (!email.trim() || !password) {
      setValidationError('Please enter both email and password.');
      return;
    }

    const res = await signIn(email, password);
    if (res.success) {
      navigate(from, { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center p-4 sm:p-6 relative">
      {/* Background radial glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[var(--accent-dim)] rounded-full blur-3xl pointer-events-none opacity-40" />

      <div className="w-full max-w-md relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--accent)] mb-4 shadow-sm">
            <Sparkles size={22} />
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            Welcome back to ZeninFlow
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5">
            Log in to your private personal productivity workspace
          </p>
        </div>

        {/* Login Card */}
        <Card elevated className="p-6 sm:p-8 backdrop-blur-md">
          <form onSubmit={handleSubmit} className="space-y-4">
            {(validationError || error) && (
              <div className="p-3 bg-[var(--danger-dim)] border border-[rgba(248,113,113,0.2)] rounded-[var(--radius)] flex items-start gap-2.5 text-xs text-[var(--danger)]">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{validationError || error}</span>
              </div>
            )}

            <Input
              label="Email Address"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoFocus
              autoComplete="email"
            />

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Password</label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="w-full bg-[var(--surface)] border border-[var(--border-strong)] rounded-[var(--radius)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--border-focus)] transition-colors"
              />
            </div>

            <Button
              type="submit"
              fullWidth
              size="lg"
              disabled={isLoading}
              className="mt-2"
            >
              {isLoading ? 'Signing in...' : 'Sign In'}
              {!isLoading && <ArrowRight size={15} />}
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-[var(--border)] text-center text-xs text-[var(--text-tertiary)]">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors ml-1"
            >
              Create free account
            </Link>
          </div>
        </Card>

        {/* Footer info */}
        <div className="mt-8 text-center text-xs text-[var(--text-tertiary)] space-x-4">
          <Link to="/privacy" className="hover:text-[var(--text-secondary)] transition-colors">Privacy Policy</Link>
          <span>·</span>
          <Link to="/terms" className="hover:text-[var(--text-secondary)] transition-colors">Terms of Service</Link>
          <span>·</span>
          <Link to="/support" className="hover:text-[var(--text-secondary)] transition-colors">Support</Link>
        </div>
      </div>
    </div>
  );
}

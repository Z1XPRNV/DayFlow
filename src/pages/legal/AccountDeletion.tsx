import { Link } from 'react-router-dom';
import { Sparkles, ArrowLeft, Trash2, ShieldAlert } from 'lucide-react';
import { Card } from '../../components/ui/Card';

export default function AccountDeletion() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text-primary)] py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--accent)] flex items-center justify-center shadow-xs">
              <Sparkles size={16} />
            </div>
            <span className="font-bold text-base">ZeninFlow</span>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ArrowLeft size={13} /> Back to ZeninFlow
          </Link>
        </div>

        {/* Title */}
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--danger-dim)] text-[var(--danger)] text-xs font-medium mb-3">
            <Trash2 size={13} /> Data Rights
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Account & Data Deletion Policy</h1>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">Last Updated: August 15, 2026</p>
        </div>

        {/* Instructions */}
        <div className="space-y-6 text-sm text-[var(--text-secondary)] leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Self-Service Account Deletion</h2>
            <p>
              ZeninFlow provides full self-service account deletion directly inside the application:
            </p>
            <ol className="list-decimal pl-5 space-y-1.5 text-xs">
              <li>Log in to your ZeninFlow account.</li>
              <li>Navigate to <strong>Settings</strong> from the main navigation sidebar.</li>
              <li>Scroll down to the <strong>Data Management & Danger Zone</strong> section.</li>
              <li>Click <strong>Delete Account</strong> and confirm the warning prompt.</li>
            </ol>
          </section>

          <Card variant="subtle" className="p-4 border-[rgba(248,113,113,0.2)] bg-[var(--danger-dim)]">
            <div className="flex gap-3">
              <ShieldAlert size={18} className="text-[var(--danger)] shrink-0 mt-0.5" />
              <div className="text-xs text-[var(--danger)] space-y-1">
                <p className="font-semibold">What happens upon deletion?</p>
                <p className="leading-relaxed opacity-90">
                  Your profile, all associated tasks, habits, daily completions, goals, milestones, calendar blocks, and focus timer logs are immediately and irreversibly purged from our PostgreSQL database via cascading delete constraints.
                </p>
              </div>
            </div>
          </Card>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Manual Deletion Requests</h2>
            <p>
              If you cannot access your account or require assisted data erasure in compliance with GDPR/CCPA regulations, please email our support team with the subject "Data Deletion Request":
            </p>
            <p className="font-mono text-xs text-[var(--text-primary)] bg-[var(--surface)] p-3 rounded-[var(--radius)] border border-[var(--border)]">
              Email: [PRIVACY_EMAIL, e.g. privacy@zeninflow.app]<br />
              Requirement: Please send the request from the email address registered to your ZeninFlow account.
            </p>
          </section>
        </div>

        <div className="pt-8 border-t border-[var(--border)] text-xs text-[var(--text-tertiary)] flex justify-between">
          <span>&copy; {new Date().getFullYear()} ZeninFlow. All rights reserved.</span>
          <div className="space-x-3">
            <Link to="/privacy" className="hover:text-[var(--text-primary)]">Privacy</Link>
            <Link to="/terms" className="hover:text-[var(--text-primary)]">Terms</Link>
          </div>
        </div>

      </div>
    </div>
  );
}

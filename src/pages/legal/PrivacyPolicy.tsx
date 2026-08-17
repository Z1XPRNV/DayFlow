import { Link } from 'react-router-dom';
import { Sparkles, ArrowLeft, Shield } from 'lucide-react';
import { Card } from '../../components/ui/Card';

export default function PrivacyPolicy() {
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
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--accent-dim)] text-[var(--accent)] text-xs font-medium mb-3">
            <Shield size={13} /> Legal & Privacy
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Privacy Policy</h1>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">Last Updated: August 15, 2026</p>
        </div>

        {/* Notice Card */}
        <Card variant="subtle" className="p-4 border-[var(--accent-dim)] bg-[var(--surface-raised)]">
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            <strong className="text-[var(--text-primary)]">Notice for Deployer:</strong> The bracketed placeholders below (<span className="text-[var(--accent)] font-mono">[COMPANY_NAME]</span>, <span className="text-[var(--accent)] font-mono">[CONTACT_EMAIL]</span>, etc.) should be customized with your organization's official legal information before commercial deployment.
          </p>
        </Card>

        {/* Content */}
        <div className="space-y-6 text-sm text-[var(--text-secondary)] leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">1. Information We Collect</h2>
            <p>
              ZeninFlow operates with a strict data minimization philosophy. We collect only the information necessary to provide your productivity workspace:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs">
              <li><strong>Account Credentials:</strong> Email address and authentication credentials stored securely via Supabase Auth.</li>
              <li><strong>User Workspace Data:</strong> Tasks, daily habits, goal milestones, calendar schedules, and focus timer logs created by your account.</li>
              <li><strong>Preferences:</strong> UI theme, timezone, working hours, and energy curve configuration.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">2. How We Use Your Data</h2>
            <p>
              Your data is exclusively used to render your private dashboard, calculate personal habit consistency, and synchronize your tasks across your authorized devices. We do not sell, rent, or monetize your personal productivity data.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">3. Data Security & Row Level Security (RLS)</h2>
            <p>
              All database records in ZeninFlow are protected by PostgreSQL Row Level Security (RLS). Every query requires cryptographic verification of your Supabase authentication token, preventing any other user from viewing or modifying your private data.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">4. Data Retention & Deletion</h2>
            <p>
              You maintain complete ownership of your data. You may export a full JSON snapshot of your data at any time via Settings. You may also permanently delete your account and all associated workspace records through the Account Settings screen.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">5. Contact Us</h2>
            <p>
              For privacy inquiries or data rights requests, please contact:
            </p>
            <p className="font-mono text-xs text-[var(--text-primary)] bg-[var(--surface)] p-3 rounded-[var(--radius)] border border-[var(--border)]">
              Support Email: [CONTACT_EMAIL, e.g. privacy@zeninflow.app]<br />
              Entity: [LEGAL_ENTITY_NAME, e.g. ZeninFlow Productivity Technologies, Inc.]<br />
              Jurisdiction: [GOVERNING_JURISDICTION, e.g. Delaware, USA]
            </p>
          </section>
        </div>

        <div className="pt-8 border-t border-[var(--border)] text-xs text-[var(--text-tertiary)] flex justify-between">
          <span>&copy; {new Date().getFullYear()} ZeninFlow. All rights reserved.</span>
          <div className="space-x-3">
            <Link to="/terms" className="hover:text-[var(--text-primary)]">Terms</Link>
            <Link to="/support" className="hover:text-[var(--text-primary)]">Support</Link>
          </div>
        </div>

      </div>
    </div>
  );
}

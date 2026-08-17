import { Link } from 'react-router-dom';
import { Sparkles, ArrowLeft, FileText } from 'lucide-react';
import { Card } from '../../components/ui/Card';

export default function TermsOfService() {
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
            <FileText size={13} /> Legal Agreement
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Terms of Service</h1>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">Last Updated: August 15, 2026</p>
        </div>

        {/* Notice Card */}
        <Card variant="subtle" className="p-4 border-[var(--accent-dim)] bg-[var(--surface-raised)]">
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            <strong className="text-[var(--text-primary)]">Notice for Deployer:</strong> Update the placeholder tags (<span className="text-[var(--accent)] font-mono">[COMPANY_NAME]</span>, <span className="text-[var(--accent)] font-mono">[GOVERNING_LAW]</span>) before public release.
          </p>
        </Card>

        {/* Content */}
        <div className="space-y-6 text-sm text-[var(--text-secondary)] leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">1. Acceptance of Terms</h2>
            <p>
              By accessing or using ZeninFlow ("the Service"), operated by [COMPANY_NAME] ("we", "us"), you agree to be bound by these Terms of Service. If you do not agree to these terms, do not access the Service.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">2. User Accounts & Security</h2>
            <p>
              You are responsible for safeguarding your account credentials. You agree to immediately notify us of any unauthorized use of your account. We reserve the right to suspend accounts that violate system integrity.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">3. User Content & Intellectual Property</h2>
            <p>
              You retain all rights and ownership to the tasks, goals, habits, notes, and productivity content you submit to ZeninFlow. We claim no intellectual property rights over your workspace content.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">4. Service Availability & Disclaimers</h2>
            <p>
              The Service is provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind. While we design ZeninFlow with robust database replication and automated backups, we recommend utilizing the JSON Export tool regularly for critical workflows.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">5. Governing Law</h2>
            <p>
              These Terms shall be governed and construed in accordance with the laws of [GOVERNING_LAW, e.g. the State of Delaware, United States], without regard to its conflict of law provisions.
            </p>
          </section>
        </div>

        <div className="pt-8 border-t border-[var(--border)] text-xs text-[var(--text-tertiary)] flex justify-between">
          <span>&copy; {new Date().getFullYear()} ZeninFlow. All rights reserved.</span>
          <div className="space-x-3">
            <Link to="/privacy" className="hover:text-[var(--text-primary)]">Privacy</Link>
            <Link to="/support" className="hover:text-[var(--text-primary)]">Support</Link>
          </div>
        </div>

      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { Sparkles, ArrowLeft, LifeBuoy, Mail, MessageSquare, HelpCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';

export default function Support() {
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
            <LifeBuoy size={13} /> Help & Community
          </div>
          <h1 className="text-3xl font-bold tracking-tight">ZeninFlow Support</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Need help with your workspace or encountered an issue? We're here to help.
          </p>
        </div>

        {/* Channels Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Mail size={16} className="text-[var(--accent)]" />
                Email Support
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-[var(--text-secondary)]">
              <p>For account issues, billing questions, or bug reports:</p>
              <p className="font-mono text-[var(--text-primary)] font-medium">[SUPPORT_EMAIL, e.g. support@zeninflow.app]</p>
              <p className="text-[11px] text-[var(--text-tertiary)]">Response time: Usually within 24 hours.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <MessageSquare size={16} className="text-emerald-400" />
                Community & Feature Ideas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-[var(--text-secondary)]">
              <p>Share feedback, request new productivity features, and join conversations:</p>
              <p className="font-mono text-[var(--text-primary)] font-medium">[COMMUNITY_URL, e.g. discord.gg/zeninflow]</p>
              <p className="text-[11px] text-[var(--text-tertiary)]">Open to all ZeninFlow practitioners.</p>
            </CardContent>
          </Card>
        </div>

        {/* Common Questions */}
        <div className="space-y-4 pt-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <HelpCircle size={16} className="text-[var(--accent)]" /> Frequently Asked Questions
          </h2>

          <div className="space-y-3">
            <Card variant="subtle" className="p-4">
              <h3 className="text-sm font-medium text-[var(--text-primary)] mb-1">How is my data protected?</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                ZeninFlow utilizes PostgreSQL Row Level Security (RLS). Every query requires a verified cryptographic JSON Web Token (JWT) matching your user identifier. Other accounts cannot see or query your data under any circumstances.
              </p>
            </Card>

            <Card variant="subtle" className="p-4">
              <h3 className="text-sm font-medium text-[var(--text-primary)] mb-1">How do I export or backup my workspace?</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Navigate to <strong>Settings → Backup & Restore</strong> to download a complete, portable JSON snapshot of all your tasks, habits, goal milestones, and focus history.
              </p>
            </Card>

            <Card variant="subtle" className="p-4">
              <h3 className="text-sm font-medium text-[var(--text-primary)] mb-1">How can I permanently delete my account?</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                You can delete your account and all associated workspace records in <strong>Settings → Data Management & Danger Zone → Delete Account</strong> or review instructions on our <Link to="/account-deletion" className="text-[var(--accent)] underline">Account Deletion</Link> page.
              </p>
            </Card>
          </div>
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

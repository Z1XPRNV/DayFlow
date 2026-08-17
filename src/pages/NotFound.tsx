import { Link } from 'react-router-dom';
import { Sparkles, ArrowLeft, Compass } from 'lucide-react';
import { Button } from '../components/ui/Button';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-[var(--surface-raised)] border border-[var(--border)] text-[var(--accent)] flex items-center justify-center mb-6 shadow-sm">
        <Compass size={32} />
      </div>

      <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)] mb-2">404 Not Found</p>
      <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-tight mb-3">
        Page Not Found
      </h1>
      <p className="text-sm text-[var(--text-secondary)] max-w-md mb-8 leading-relaxed">
        The page or resource you are looking for does not exist or may have been relocated.
      </p>

      <div className="flex items-center gap-3">
        <Link to="/">
          <Button size="lg" icon={<ArrowLeft size={16} />}>
            Back to Dashboard
          </Button>
        </Link>
      </div>

      <div className="mt-16 flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
        <Sparkles size={14} className="text-[var(--accent)]" />
        <span>ZeninFlow OS</span>
      </div>
    </div>
  );
}

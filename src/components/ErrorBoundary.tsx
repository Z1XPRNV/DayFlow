import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './ui/Button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ZeninFlow Error Boundary caught an error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[var(--danger-dim)] border border-[rgba(248,113,113,0.2)] text-[var(--danger)] flex items-center justify-center mb-6 shadow-sm">
            <AlertTriangle size={28} />
          </div>

          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight mb-2">
            Something unexpected occurred
          </h1>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mb-6 leading-relaxed">
            ZeninFlow encountered an issue while rendering this view. Your saved data remains safe in the database.
          </p>

          <Button onClick={this.handleReset} icon={<RotateCcw size={14} />}>
            Reload Application
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}

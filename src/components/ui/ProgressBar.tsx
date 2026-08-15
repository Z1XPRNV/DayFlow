import React from 'react';
import { cn } from '../../lib/utils';

export interface ProgressBarProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  size?: 'sm' | 'md' | 'lg';
  color?: string;
}

export const ProgressBar = React.forwardRef<HTMLDivElement, ProgressBarProps>(
  ({ className, value, size = 'md', color = 'var(--accent)', ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('w-full bg-[var(--border-strong)] rounded-full overflow-hidden', {
          'h-1': size === 'sm',
          'h-1.5': size === 'md',
          'h-2': size === 'lg',
        }, className)}
        {...props}
      >
        <div
          className="h-full transition-all duration-500 rounded-full"
          style={{ width: `${Math.min(100, Math.max(0, value))}%`, backgroundColor: color }}
        />
      </div>
    );
  }
);
ProgressBar.displayName = 'ProgressBar';

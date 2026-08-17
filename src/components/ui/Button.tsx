import React from 'react';
import { cn } from '../../lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'purple';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, icon, fullWidth = false, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center gap-2 font-medium transition-colors whitespace-nowrap shrink-0 select-none disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-[var(--border-focus)]',
          {
            'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]': variant === 'primary' || variant === 'purple',
            'bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--surface-raised)]': variant === 'secondary',
            'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)]': variant === 'ghost',
            'bg-[var(--danger-dim)] text-[var(--danger)] border border-[rgba(248,113,113,0.2)] hover:bg-[rgba(248,113,113,0.2)]': variant === 'danger',
            'h-7 px-3 text-xs rounded-[var(--radius-sm)]': size === 'sm',
            'h-8 px-4 text-sm rounded-[var(--radius)]': size === 'md',
            'h-10 px-5 text-sm rounded-[var(--radius-md)]': size === 'lg',
            'w-full justify-center': fullWidth,
          },
          className
        )}
        {...props}
      >
        {loading ? (
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : icon ? (
          <span className="shrink-0">{icon}</span>
        ) : null}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

import React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  size?: 'sm' | 'md';
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'default', size = 'md', children, style, ...props }, ref) => {
    return (
      <span
        ref={ref}
        style={style}
        className={cn(
          'inline-flex items-center justify-center font-medium rounded-[var(--radius-sm)]',
          {
            'bg-[var(--surface-raised)] text-[var(--text-secondary)]': variant === 'default',
            'bg-[var(--success-dim)] text-[var(--success)]': variant === 'success',
            'bg-[var(--warning-dim)] text-[var(--warning)]': variant === 'warning',
            'bg-[var(--danger-dim)] text-[var(--danger)]': variant === 'danger',
            'bg-[var(--info-dim)] text-[var(--info)]': variant === 'info',
            'text-[11px] px-2 py-0.5': size === 'sm' || size === 'md',
          },
          className
        )}
        {...props}
      >
        {children}
      </span>
    );
  }
);
Badge.displayName = 'Badge';

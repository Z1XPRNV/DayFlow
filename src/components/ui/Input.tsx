import React from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, ...props }, ref) => {
    return (
      <div className="w-full flex flex-col">
        {label && (
          <label className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 block">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={cn(
            'w-full bg-[var(--surface)] border border-[var(--border-strong)] rounded-[var(--radius)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--border-focus)] transition-colors',
            error && 'border-[var(--danger)] focus:border-[var(--danger)]',
            className
          )}
          {...props}
        />
        {(error || helperText) && (
          <p className={cn('text-[11px] mt-1', error ? 'text-[var(--danger)]' : 'text-[var(--text-tertiary)]')}>
            {error || helperText}
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';

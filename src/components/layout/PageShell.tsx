import type React from 'react';
import { cn } from '../../lib/utils';

export interface PageShellProps {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  maxWidth?: 'default' | 'wide' | 'narrow' | 'full';
  className?: string;
  children: React.ReactNode;
}

export function PageShell({
  title,
  subtitle,
  actions,
  maxWidth = 'default',
  className,
  children,
}: PageShellProps) {
  const maxWidthClass =
    maxWidth === 'wide'
      ? 'max-w-7xl'
      : maxWidth === 'narrow'
      ? 'max-w-3xl'
      : maxWidth === 'full'
      ? 'w-full'
      : 'max-w-6xl';

  return (
    <div className={cn('flex flex-col w-full mx-auto pb-12', maxWidthClass, className)}>
      {title && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pt-1">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)] tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                {subtitle}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex items-center gap-2 shrink-0">
              {actions}
            </div>
          )}
        </div>
      )}
      <div className="flex-1 w-full slide-up">
        {children}
      </div>
    </div>
  );
}

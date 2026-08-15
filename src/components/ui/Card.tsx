import React from 'react';
import { cn } from '../../lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'subtle' | 'interactive';
  elevated?: boolean;
  hover?: boolean; 
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = 'default', elevated, onClick, hover, padding, children, ...props }, ref) => {
    const isInteractive = variant === 'interactive' || !!onClick || hover;
    const isElevated = variant === 'elevated' || elevated;
    const isSubtle = variant === 'subtle';

    return (
      <div
        ref={ref}
        onClick={onClick}
        className={cn(
          'rounded-[var(--radius-lg)] border transition-all duration-150',
          isSubtle
            ? 'bg-[var(--bg-subtle)] border-[var(--border)]'
            : isElevated
            ? 'bg-[var(--surface-raised)] border-[var(--border-strong)] shadow-[var(--shadow-sm)]'
            : 'bg-[var(--surface)] border-[var(--border)]',
          isInteractive
            ? 'cursor-pointer hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-sm)]'
            : '',
          padding === 'none'
            ? 'p-0'
            : padding === 'sm'
            ? 'p-3.5'
            : padding === 'lg'
            ? 'p-6 sm:p-8'
            : 'p-5',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={cn('flex flex-col space-y-1 mb-4', className)} {...props}>
      {children}
    </div>
  )
);
CardHeader.displayName = 'CardHeader';

export const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, children, ...props }, ref) => (
    <h3 ref={ref} className={cn('text-sm font-semibold text-[var(--text-primary)] tracking-tight', className)} {...props}>
      {children}
    </h3>
  )
);
CardTitle.displayName = 'CardTitle';

export const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, children, ...props }, ref) => (
    <p ref={ref} className={cn('text-xs text-[var(--text-secondary)] mt-0.5', className)} {...props}>
      {children}
    </p>
  )
);
CardDescription.displayName = 'CardDescription';

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={cn('', className)} {...props}>
      {children}
    </div>
  )
);
CardContent.displayName = 'CardContent';

export const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div ref={ref} className={cn('flex items-center pt-4 mt-4 border-t border-[var(--border)]', className)} {...props}>
      {children}
    </div>
  )
);
CardFooter.displayName = 'CardFooter';

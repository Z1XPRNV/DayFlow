import React from 'react';
import { cn } from '../../lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  onClick?: () => void;
  hover?: boolean; 
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, elevated, onClick, hover, padding, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        onClick={onClick}
        className={cn(
          'border border-[var(--border)] rounded-[var(--radius-lg)]',
          elevated ? 'bg-[var(--surface-raised)]' : 'bg-[var(--surface)]',
          onClick || hover ? 'cursor-pointer hover:border-[var(--border-strong)] transition-colors' : '',
          padding === 'none' ? 'p-0' :
          padding === 'sm' ? 'p-4' :
          padding === 'lg' ? 'p-8' :
          'p-5 sm:p-6',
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

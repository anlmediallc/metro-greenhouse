import React from 'react';
import { cn } from './utils';

export type BadgeVariant = 'default' | 'brand' | 'success' | 'warning' | 'error' | 'muted' | 'outline';
export type BadgeSize = 'sm' | 'md';

export function Badge({ children, variant = 'default', size = 'md', className }: { children: React.ReactNode; variant?: BadgeVariant; size?: BadgeSize; className?: string }) {
  const base = 'inline-flex items-center rounded-full font-medium';
  const sizeCls = size === 'sm' ? 'text-xs px-2.5 py-0.5' : 'text-sm px-3 py-1';
  const variantCls: Record<BadgeVariant, string> = {
    default: 'bg-[var(--color-muted)] text-[var(--color-ivory)]',
    brand: 'bg-[var(--color-brass)] text-[var(--color-obsidian)]',
    success: 'bg-[var(--color-success)] text-white',
    warning: 'bg-[var(--color-warning)] text-[var(--color-ivory)]',
    error: 'bg-[var(--color-destructive)] text-white',
    muted: 'bg-transparent text-[var(--color-muted)]',
    outline: 'bg-transparent border border-[var(--color-border)] text-[var(--color-ivory)]',
  };

  return <span className={cn(base, sizeCls, variantCls[variant], className)}>{children}</span>;
}

export default Badge;

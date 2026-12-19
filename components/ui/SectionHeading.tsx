import React from 'react';
import { cn } from './utils';

export interface SectionHeadingProps {
  id?: string;
  level?: 1 | 2 | 3;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  align?: 'left' | 'center' | 'right';
  className?: string;
}

export default function SectionHeading({ id, level = 2, eyebrow, title, subtitle, align = 'left', className }: SectionHeadingProps) {
  const Heading = level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3';
  const alignCls = align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left';

  return (
    <div id={id} className={cn('mb-4', alignCls, className)}>
      {eyebrow && <div className="text-xs uppercase tracking-wide text-[var(--color-muted)] mb-1">{eyebrow}</div>}
      <Heading className="text-2xl font-semibold">{title}</Heading>
      {subtitle && <p className="text-sm mt-1 text-[var(--color-muted)]">{subtitle}</p>}
    </div>
  );
}

import React from 'react';
import { cn } from './utils';

export type CardVariant = 'elevated' | 'flat';
export type CardSize = 'sm' | 'md';

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'article' | 'div' | 'li';
  variant?: CardVariant;
  size?: CardSize;
  image?: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  clickable?: boolean; // visual cue and optional role/button behavior handled by caller
}

export default function Card({
  as = 'article',
  variant = 'elevated',
  size = 'md',
  image,
  header,
  footer,
  className,
  children,
  ...props
}: CardProps) {
  // Use a flexible element type for dynamic tag rendering. Consumers control semantics
  // (article/div/li). React.ElementType provides a typed element constructor
  // without resorting to `any`.
  const Tag: React.ElementType = as;

  const variantCls = variant === 'elevated' ? 'shadow-sm border-[var(--color-border)]' : 'border border-[var(--color-border)] bg-[var(--color-ivory)]';
  const sizeCls = size === 'sm' ? 'p-3' : 'p-4';

  return (
    <Tag className={cn('rounded-md overflow-hidden focus-within:ring focus-within:ring-[var(--color-brass)]', variantCls, sizeCls, className)} {...props}>
      {image && <div className="w-full">{image}</div>}
      {header && <header className="px-0">{header}</header>}
      <div className="px-0">{children}</div>
      {footer && <footer className="mt-3">{footer}</footer>}
    </Tag>
  );
}

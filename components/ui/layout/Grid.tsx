import React from 'react';

export default function Grid({ children, cols = 3, gap = 'md', className = '' }: { children: React.ReactNode; cols?: number; gap?: 'sm'|'md'|'lg'; className?: string }) {
  const gapClass = gap === 'sm' ? 'gap-2' : gap === 'lg' ? 'gap-6' : 'gap-4';
  const colsClass = `grid-cols-1 sm:grid-cols-2 lg:grid-cols-${cols}`;
  return <div className={`grid ${colsClass} ${gapClass} ${className}`}>{children}</div>;
}

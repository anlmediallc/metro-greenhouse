import React from 'react';

export default function Stack({ children, gap = 'md', align='stretch', className='' }: { children: React.ReactNode; gap?: 'sm'|'md'|'lg'; align?: string; className?: string }) {
  const gaps: Record<string,string> = { sm: 'space-y-2', md: 'space-y-4', lg: 'space-y-6' };
  return <div className={`${gaps[gap]} flex flex-col items-${align} ${className}`}>{children}</div>;
}

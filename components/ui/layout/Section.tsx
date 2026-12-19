import React from 'react';

export default function Section({ children, as: Tag = 'section', className = '', bg }: { children: React.ReactNode; as?: React.ElementType; className?: string; bg?: 'none'|'muted'|'dark' }) {
  const bgClass = bg === 'dark' ? 'bg-[var(--color-obsidian)]' : (bg === 'muted' ? 'bg-[var(--color-elevated)]' : '');
  return (
    <Tag className={`${bgClass} py-8 ${className}`}>
      {children}
    </Tag>
  );
}

import React from 'react';

export default function Container({ children, size = 'lg', className = '' }: { children: React.ReactNode; size?: 'sm'|'md'|'lg'|'xl'; className?: string }) {
  const sizes: Record<string,string> = {
    sm: 'max-w-screen-sm',
    md: 'max-w-screen-md',
    lg: 'max-w-screen-lg',
    xl: 'max-w-screen-xl'
  };
  return (
    <div className={`w-full px-4 sm:px-6 ${sizes[size]} mx-auto ${className}`}> {children} </div>
  );
}

import React from 'react';
import { cn } from './utils';

export interface FilterChipProps {
  label: string;
  selected?: boolean;
  onToggle?: () => void;
  onRemove?: () => void;
  size?: 'sm' | 'md';
  variant?: 'default' | 'outline' | 'brand';
  disabled?: boolean;
  removable?: boolean;
}

export default function FilterChip({ label, selected = false, onToggle, onRemove, size = 'md', variant = 'default', disabled = false, removable = false }: FilterChipProps) {
  const sizeCls = size === 'sm' ? 'text-xs px-2 py-0.5 rounded' : 'text-sm px-3 py-1 rounded-md';
  const base = 'inline-flex items-center gap-2';
  const variantCls = variant === 'brand' ? 'bg-[var(--color-brass)] text-[var(--color-obsidian)]' : variant === 'outline' ? 'border border-[var(--color-border)] text-[var(--color-ivory)]' : 'bg-[var(--color-muted)] text-[var(--color-ivory)]';

  const toggleCls = cn(base, sizeCls, variantCls, disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer', selected ? 'ring-2 ring-[var(--color-brass)]' : '');

  return (
    <div className="inline-flex items-center" aria-hidden={false}>
      <button
        type="button"
        className={toggleCls}
        aria-pressed={selected}
        onClick={disabled ? undefined : onToggle}
        disabled={disabled}
      >
        <span>{label}</span>
      </button>
      {removable && (
        <button
          type="button"
          className="ml-2 text-xs text-[var(--color-muted)] hover:text-[var(--color-ivory)]"
          onClick={onRemove}
          aria-label={`Remove filter: ${label}`}
          disabled={disabled}
        >
          ✕
        </button>
      )}
    </div>
  );
}

import React from 'react';

export type Strength = 'mild' | 'medium' | 'medium-full' | 'full';

export function StrengthIndicator({
  strength = 'mild',
  compact = false,
  label,
}: {
  strength?: Strength;
  compact?: boolean;
  label?: string;
}) {
  const steps = ['mild', 'medium', 'medium-full', 'full'];
  const index = steps.indexOf(strength);

  return (
    <div className={compact ? 'flex items-center gap-2 text-sm' : 'space-y-2'}>
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium">{label || 'Strength'}</span>
        <span className="sr-only">{`Strength: ${strength}`}</span>
      </div>
      <div aria-hidden className={`flex gap-1 ${compact ? '' : 'h-2'}`}>
        {steps.map((s, i) => (
          <div key={s} className={`flex-1 rounded ${i <= index ? 'bg-[var(--color-brass)]' : 'bg-[var(--color-border)]'}`} style={{ height: compact ? 6 : 10 }} />
        ))}
      </div>
    </div>
  );
}

export default StrengthIndicator;

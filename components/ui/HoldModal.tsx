 'use client';

import React from 'react';
import { trapFocus } from '../../lib/focusTrap';
import Button from './Button';
import HoldRequestForm from '../HoldRequestForm';

interface HoldModalProps {
  open: boolean;
  onClose: () => void;
  productId: string;
  productName: string;
  requestsEnabled?: boolean;
  defaultQuantity?: number;
}

export default function HoldModal({
  open,
  onClose,
  productId,
  productName,
  requestsEnabled = false,
  defaultQuantity = 1,
}: HoldModalProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const trapCleanup = React.useRef<(() => void) | null>(null);

  React.useEffect(() => {
    if (!open) return undefined;

    if (ref.current) {
      // activate focus trap (handles tab wrapping and scroll lock + focus restoration)
      trapCleanup.current = trapFocus(ref.current);

      // focus the first focusable element inside the container
      const focusable = ref.current.querySelectorAll<HTMLElement>(
        'a[href], button, textarea, input, select, [tabindex]:not([tabindex="-1"])'
      );
      focusable[0]?.focus();
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      // run trap cleanup (restores focus and body overflow)
      try {
        trapCleanup.current?.();
      } catch {
        // ignore
      }
      trapCleanup.current = null;
    };
  }, [open, onClose]);

  if (!open) return null;

  if (typeof document === 'undefined') return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="hold-modal-title">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      <div ref={ref} className="relative z-10 w-full max-w-lg mx-4 bg-[var(--color-obsidian)] p-6 rounded">
        <h2 id="hold-modal-title" className="text-xl font-semibold">Request hold: {productName}</h2>
        <HoldRequestForm productId={productId} requestsEnabled={requestsEnabled} defaultQuantity={defaultQuantity} />

        <div className="mt-4 flex justify-end">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}

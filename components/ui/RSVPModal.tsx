'use client';

import React from 'react';
import Button from './Button';
import { trapFocus } from '../../lib/focusTrap';
import RSVPRequestForm from '../RSVPRequestForm';

interface RSVPModalProps {
  open: boolean;
  onClose: () => void;
  eventId: string;
  eventTitle: string;
  requestsEnabled?: boolean;
}

export default function RSVPModal({
  open,
  onClose,
  eventId,
  eventTitle,
  requestsEnabled = false,
}: RSVPModalProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const cleanupRef = React.useRef<(() => void) | null>(null);

  React.useEffect(() => {
    if (!open) return undefined;
    if (ref.current) {
      cleanupRef.current = trapFocus(ref.current);
      const focusable = ref.current.querySelectorAll<HTMLElement>('a[href], button, textarea, input, select, [tabindex]:not([tabindex="-1"])');
      focusable[0]?.focus();
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      try { cleanupRef.current?.(); } catch {}
      cleanupRef.current = null;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="rsvp-modal-title">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div ref={ref} className="relative z-10 w-full max-w-md mx-4 bg-[var(--color-obsidian)] p-6 rounded">
        <h2 id="rsvp-modal-title" className="text-xl font-semibold">RSVP: {eventTitle}</h2>
        <RSVPRequestForm eventId={eventId} requestsEnabled={requestsEnabled} />
        <div className="mt-4 flex justify-end">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { trapFocus } from '../lib/focusTrap';
import { METRO_BUSINESS_INFO } from '../data/metroGreenhouseBusiness';

export const AGE_CONFIRMATION_KEY = 'metro-greenhouse-age-confirmed-v1';

type GateStatus = 'checking' | 'required' | 'allowed';

export default function AgeGate() {
  const [status, setStatus] = useState<GateStatus>('checking');
  const [declined, setDeclined] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let verified = false;
    try {
      verified = sessionStorage.getItem(AGE_CONFIRMATION_KEY) === 'yes';
    } catch {
      verified = false;
    }
    setStatus(verified ? 'allowed' : 'required');
  }, []);

  const handleEnter = () => {
    try {
      sessionStorage.setItem(AGE_CONFIRMATION_KEY, 'yes');
    } catch {
      // The visitor has explicitly confirmed; continue to show this session's page.
    }
    setStatus('allowed');
  };

  useEffect(() => {
    if (status !== 'required' || !dialogRef.current) return undefined;
    const restore = trapFocus(dialogRef.current);
    const first = dialogRef.current.querySelector<HTMLElement>(
      'button, [href], input, [tabindex]:not([tabindex="-1"])',
    );
    first?.focus();
    return restore;
  }, [status, declined]);

  if (status === 'allowed') return null;

  if (status === 'checking') {
    return (
      <div
        data-testid="agegate-cover"
        aria-hidden="true"
        className="fixed inset-0 z-[100]"
        style={{ background: '#111d15' }}
      />
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="agegate-title"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#111d15] px-4 py-6 text-[#f9f4e5]"
    >
      <div
        ref={dialogRef}
        className="my-auto w-full max-w-[490px] rounded-3xl border border-[#fff6cc]/20 bg-[#111d15] px-6 py-8 text-center shadow-2xl sm:px-10 sm:py-10"
      >
        <p className="mx-auto inline-block rounded-lg bg-[#fff6cc] px-4 py-3 font-serif text-lg font-bold uppercase leading-none text-[#32351e] sm:text-2xl">
          {METRO_BUSINESS_INFO.storeName}
        </p>
        <p className="mt-7 text-sm font-semibold uppercase tracking-[0.2em] text-[#fff6cc]">
          Age confirmation
        </p>
        <h1 id="agegate-title" className="mt-3 font-serif text-3xl font-bold italic leading-tight sm:text-5xl">
          {declined ? 'Access restricted' : 'Are you 21 or older?'}
        </h1>
        <p className="mx-auto mt-4 max-w-[340px] text-[#d8d8c4]" role={declined ? 'status' : undefined}>
          {declined
            ? 'You must be 21 or older to enter this website.'
            : 'You must be 21 years of age or older to enter. We do not ask for your date of birth.'}
        </p>
        <div className="mt-7 grid gap-3">
          {declined ? (
            <button
              type="button"
              className="min-h-12 rounded-lg bg-[#fff6cc] px-5 py-3 font-semibold text-[#32351e] hover:bg-[#fbebaa] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff6cc]"
              onClick={() => setDeclined(false)}
            >
              Back to age confirmation
            </button>
          ) : (
            <>
              <button
                type="button"
                className="min-h-12 rounded-lg bg-[#fff6cc] px-5 py-3 font-semibold text-[#32351e] hover:bg-[#fbebaa] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff6cc]"
                onClick={handleEnter}
              >
                Yes, I am 21 or older
              </button>
              <button
                type="button"
                className="min-h-12 rounded-lg border border-[#fff6cc]/50 px-5 py-3 font-semibold text-[#fff6cc] hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff6cc]"
                onClick={() => setDeclined(true)}
              >
                No, I am under 21
              </button>
            </>
          )}
        </div>
        <p className="mx-auto mt-7 max-w-sm text-xs leading-relaxed text-[#d8d8c4]">
          Entry confirms you are 21 or older. This design preview does not sell products or process transactions.
        </p>
      </div>
    </div>
  );
}

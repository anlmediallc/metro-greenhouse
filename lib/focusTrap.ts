export function trapFocus(container: HTMLElement) {
  const previousActive = (typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null);
  // prevent background scrolling while trap is active
  const previousBodyOverflow = typeof document !== 'undefined' ? document.body.style.overflow : '';
  try { if (typeof document !== 'undefined') document.body.style.overflow = 'hidden'; } catch {}

  const focusable = container.querySelectorAll<HTMLElement>(
    'a[href], button, textarea, input, select, [tabindex]:not([tabindex="-1"])'
  );
  const first = focusable.item(0) as HTMLElement | null;
  const last = focusable.item(focusable.length - 1) as HTMLElement | null;

  function keyListener(e: KeyboardEvent) {
    if (e.key === 'Tab') {
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }
  }

  container.addEventListener('keydown', keyListener as EventListener);

  return () => {
    container.removeEventListener('keydown', keyListener as EventListener);
    try {
      if (typeof document !== 'undefined') {
        document.body.style.overflow = previousBodyOverflow || '';
        // restore previous focus
        previousActive?.focus();
      }
    } catch {
      // ignore
    }
  };
}

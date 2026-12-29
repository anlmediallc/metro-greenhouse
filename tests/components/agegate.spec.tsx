// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import AgeGate, { AGE_CONFIRMATION_KEY } from '../../components/AgeGate';

const navigation = vi.hoisted(() => ({ pathname: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => navigation.pathname }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('AgeGate', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    navigation.pathname = '/';
    sessionStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('initial render (server HTML) shows an opaque cover, no dialog, and ignores sessionStorage', () => {
    sessionStorage.setItem('po_age', '1');
    const html = renderToString(<AgeGate />);
    expect(html).toContain('data-testid="agegate-cover"');
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain('ENTER');
  });

  it('hydrates without a mismatch before applying stored verification', async () => {
    sessionStorage.setItem(AGE_CONFIRMATION_KEY, 'yes');
    const html = renderToString(
      <>
        <AgeGate />
        <main data-testid="protected-content">Protected content</main>
      </>,
    );
    act(() => root.unmount());
    container.innerHTML = html;
    const hydrationErrors: unknown[][] = [];
    const consoleError = vi.spyOn(console, 'error').mockImplementation((...args) => {
      hydrationErrors.push(args);
    });

    try {
      await act(async () => {
        root = hydrateRoot(
          container,
          <>
            <AgeGate />
            <main data-testid="protected-content">Protected content</main>
          </>,
        ) as unknown as Root;
      });

      expect(hydrationErrors).toEqual([]);
      expect(container.querySelector('[data-testid="agegate-cover"]')).toBeNull();
      expect(container.querySelector('[data-testid="protected-content"]')?.textContent).toBe('Protected content');
    } finally {
      consoleError.mockRestore();
    }
  });

  it('new visitor sees the age dialog after mount', () => {
    act(() => root.render(<AgeGate />));
    expect(container.querySelector('[role="dialog"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="agegate-cover"]')).toBeNull();
    expect(container.textContent).toContain('21 or older');
    expect(container.querySelector('img[alt="Metro Greenhouse Cannabis Dispensary"]')).not.toBeNull();
  });

  it('keeps access restricted after declining and permits returning to the age prompt', () => {
    act(() => root.render(<AgeGate />));
    const decline = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes('No, I am under 21'));
    act(() => decline?.click());
    expect(container.textContent).toContain('Access restricted');
    expect(container.textContent).toContain('You must be 21 or older to enter this website.');
    expect(Array.from(container.querySelectorAll('button')).some((button) => button.textContent?.includes('Yes, I am 21 or older'))).toBe(false);
    const back = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes('Back to age confirmation'));
    act(() => back?.click());
    expect(container.textContent).toContain('Are you 21 or older?');
  });

  it('returning verified visitor sees nothing after mount and never the dialog', () => {
    sessionStorage.setItem(AGE_CONFIRMATION_KEY, 'yes');
    act(() => root.render(<AgeGate />));
    expect(container.innerHTML).toBe('');
  });

  it('confirmation stores the session and removes the gate for refreshes in this tab', () => {
    act(() => root.render(<AgeGate />));
    const button = Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes('Yes, I am 21 or older'));
    expect(button).toBeDefined();
    act(() => button!.click());
    expect(container.innerHTML).toBe('');
    expect(sessionStorage.getItem(AGE_CONFIRMATION_KEY)).toBe('yes');

    act(() => root.render(<AgeGate />));
    expect(container.innerHTML).toBe('');
  });

  it('treats unavailable storage as a new visitor', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'sessionStorage')!;
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      get() { throw new Error('blocked'); },
    });
    try {
      act(() => root.render(<AgeGate />));
      expect(container.querySelector('[role="dialog"]')).not.toBeNull();
    } finally {
      Object.defineProperty(window, 'sessionStorage', original);
    }
  });
});

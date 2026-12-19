// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let mockPath = '/catalog/';
vi.mock('next/navigation', () => ({
  usePathname: () => mockPath,
  useRouter: () => ({ push: vi.fn() }),
}));

import Header from '../../components/Header';

describe('Header', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    mockPath = '/catalog/';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const linkByText = (text: string) =>
    Array.from(container.querySelectorAll('a')).find((a) => a.textContent === text)!;

  it('server render is deterministic (not scrolled)', () => {
    expect(renderToString(<Header />)).toContain('data-scrolled="false"');
  });

  it('marks the current route as active', () => {
    act(() => root.render(<Header />));
    expect(linkByText('COLLECTION').getAttribute('aria-current')).toBe('page');
    expect(linkByText('EVENTS').getAttribute('aria-current')).toBeNull();
  });

  it('does not mark hash links active', () => {
    mockPath = '/';
    act(() => root.render(<Header />));
    expect(linkByText('HUMIDOR').getAttribute('aria-current')).toBeNull();
  });

  it('updates scrolled state after mount when the page scrolls', () => {
    act(() => root.render(<Header />));
    const header = container.querySelector('header')!;
    expect(header.getAttribute('data-scrolled')).toBe('false');
    act(() => {
      Object.defineProperty(window, 'scrollY', { value: 200, configurable: true });
      window.dispatchEvent(new Event('scroll'));
    });
    expect(header.getAttribute('data-scrolled')).toBe('true');
  });
});

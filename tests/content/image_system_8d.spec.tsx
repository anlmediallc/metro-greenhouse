// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import ImageFrame from '../../components/media/ImageFrame';
import { IMAGE_MANIFEST, pendingImageEntries } from '../../lib/content/imageManifest';
import { BRAND_BACKDROP } from '../../lib/content/backdrop';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const root = path.resolve(__dirname, '..', '..');

function render(el: React.ReactElement) {
  const container = document.createElement('div');
  act(() => {
    createRoot(container).render(el);
  });
  return container;
}

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.next', '.next-staging', 'admin', 'dev'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(tsx?|css)$/.test(e.name)) out.push(p);
  }
  return out;
}

describe('ImageFrame', () => {
  it('renders an image with lazy loading and alt fallback', () => {
    const c = render(<ImageFrame src="/images/x.jpg" fallbackAlt="Product name" />);
    const img = c.querySelector('img')!;
    expect(img.getAttribute('alt')).toBe('Product name');
    expect(img.getAttribute('loading')).toBe('lazy');
  });
  it('prefers supplied alt text and eager loading for priority', () => {
    const c = render(<ImageFrame src="/images/x.jpg" alt="Given" fallbackAlt="Fallback" priority />);
    const img = c.querySelector('img')!;
    expect(img.getAttribute('alt')).toBe('Given');
    expect(img.getAttribute('loading')).toBe('eager');
  });
  it('shows a branded placeholder, not a fake photo, when src is missing', () => {
    const c = render(<ImageFrame fallbackAlt="Product" aspectRatio="16 / 9" />);
    expect(c.querySelector('img')).toBeNull();
    expect(c.querySelector('[role="img"][aria-label="No image available"]')).not.toBeNull();
    expect((c.firstElementChild as HTMLElement).style.aspectRatio).toBe('16 / 9');
  });
});

describe('image manifest', () => {
  it('has unique ids, alt text field, rights and a status for every entry', () => {
    const ids = new Set(IMAGE_MANIFEST.map((e) => e.id));
    expect(ids.size).toBe(IMAGE_MANIFEST.length);
    for (const e of IMAGE_MANIFEST) {
      expect(typeof e.alt).toBe('string');
      expect(e.rights.length).toBeGreaterThan(0);
      expect(e.page.length).toBeGreaterThan(0);
    }
  });
  it('does not call an image verified unless a real local file exists', () => {
    for (const e of IMAGE_MANIFEST) {
      if (e.status === 'verified') {
        expect(e.file, e.id).toBeTruthy();
        expect(e.alt.length, e.id).toBeGreaterThan(0);
        expect(fs.existsSync(path.join(root, 'public', e.file!)), e.id).toBe(true);
      } else {
        expect(e.file, e.id).toBeUndefined();
      }
    }
    expect(pendingImageEntries().length).toBeGreaterThan(0);
  });
});

describe('public source hygiene', () => {
  const files = [...walk(path.join(root, 'app')), ...walk(path.join(root, 'components')), ...walk(path.join(root, 'lib'))];
  it('has no external image hotlinks', () => {
    for (const f of files) {
      const src = fs.readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/images\.unsplash\.com|pexels\.com|pixabay\.com/);
    }
  });
  it('has no lorem ipsum', () => {
    for (const f of files) expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/lorem ipsum/i);
  });
  it('references only local /images assets that exist', () => {
    for (const f of files) {
      const src = fs.readFileSync(f, 'utf8');
      for (const m of src.matchAll(/['"`](\/images\/[^'"`\s]+)['"`]/g)) {
        expect(fs.existsSync(path.join(root, 'public', m[1])), `${f}: ${m[1]}`).toBe(true);
      }
    }
  });
  it('uses a CSS-only backdrop', () => {
    expect(BRAND_BACKDROP).not.toMatch(/url\(/);
  });
});

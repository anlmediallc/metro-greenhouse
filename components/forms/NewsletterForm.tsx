"use client";
import { useState } from 'react';

export default function NewsletterForm() {
  const [email, setEmail] = useState('');
  return (
    <form onSubmit={(e) => { e.preventDefault(); alert('Subscribed: ' + email); }} className="flex">
      <input value={email} onChange={(e) => setEmail(e.target.value)} className="flex-1 px-3 py-3 text-sm border-y border-l" style={{ background: 'var(--color-charcoal)', borderColor: 'var(--color-border)', color: 'var(--color-ivory)', fontFamily: 'var(--font-body)' }} placeholder="Your email" />
      <button className="px-4 py-3 text-sm" style={{ background: 'var(--color-brass)', color: 'var(--color-obsidian)' }}>→</button>
    </form>
  );
}

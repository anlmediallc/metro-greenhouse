"use client";
import { useState } from 'react';
import { AuthAlert, AuthButton, AuthField, authLinkClass } from '../../../components/admin/AuthUi';

export default function ResetPasswordForm({ tokenHash }: { tokenHash: string }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirm?: string }>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const errs: { password?: string; confirm?: string } = {};
    if (password.length < 12) errs.password = 'Use at least 12 characters.';
    else if (password.length > 128) errs.password = 'Use no more than 128 characters.';
    if (password !== confirm) errs.confirm = 'Passwords do not match.';
    setFieldErrors(errs);
    if (errs.password || errs.confirm) return;

    setLoading(true);
    try {
      const res = await fetch('/admin/reset-password/submit/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token_hash: tokenHash, password }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) setDone(true);
      else setError(body.error || 'The password could not be updated.');
    } catch {
      setError('The password could not be updated. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-5">
        <AuthAlert kind="success">Password updated. All previous sessions have been signed out.</AuthAlert>
        <a href="/admin/signin/" className="block w-full bg-brass px-6 py-3 text-center text-sm font-semibold uppercase tracking-widest text-obsidian hover:bg-brassHover">
          Go to sign in
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5" aria-label="Choose a new password">
      {error && (
        <AuthAlert kind="error">
          {error} <a href="/admin/forgot-password/" className={authLinkClass}>Request a new link</a>
        </AuthAlert>
      )}
      <AuthField id="reset-password" label="New password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={12} maxLength={128} autoComplete="new-password" autoFocus hint="At least 12 characters." error={fieldErrors.password} />
      <AuthField id="reset-confirm" label="Confirm new password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" error={fieldErrors.confirm} />
      <AuthButton busy={loading} busyLabel="Updating...">Update password</AuthButton>
    </form>
  );
}

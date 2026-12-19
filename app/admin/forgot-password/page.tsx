"use client";
import { useState } from 'react';
import { AuthAlert, AuthButton, AuthField, AuthShell, authLinkClass } from '../../../components/admin/AuthUi';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setFieldError('Enter a valid email address.');
      return;
    }
    setFieldError(null);
    setLoading(true);
    try {
      const res = await fetch('/admin/forgot-password/request/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) setMessage(body.message || 'If an account exists for that email, a password reset link has been sent.');
      else setError(body.error || 'Request failed. Please try again.');
    } catch {
      setError('Request failed. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Reset your password" subtitle="Enter your staff email and we will send a reset link if an account exists.">
      <form onSubmit={handleSubmit} noValidate className="space-y-5" aria-label="Request a password reset">
        {message && <AuthAlert kind="success">{message}</AuthAlert>}
        {error && <AuthAlert kind="error">{error}</AuthAlert>}
        <AuthField id="forgot-email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" autoFocus error={fieldError} />
        <AuthButton busy={loading} busyLabel="Sending...">Send reset link</AuthButton>
        <p className="text-center">
          <a href="/admin/signin/" className={authLinkClass}>Back to sign in</a>
        </p>
      </form>
    </AuthShell>
  );
}

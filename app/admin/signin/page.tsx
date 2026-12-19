"use client";
import { useState } from 'react';
import { AuthAlert, AuthButton, AuthField, AuthShell, authLinkClass } from '../../../components/admin/AuthUi';

export default function AdminSignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const errs: { email?: string; password?: string } = {};
    if (!email.trim()) errs.email = 'Enter your email address.';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) errs.email = 'Enter a valid email address.';
    if (!password) errs.password = 'Enter your password.';
    setFieldErrors(errs);
    if (errs.email || errs.password) return;

    setLoading(true);
    try {
      const res = await fetch('/admin/signin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password })
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError((body && (body.error || body.message)) || 'Sign-in failed. Please try again.');
      } else {
        window.location.href = '/admin';
      }
    } catch {
      setError('Sign-in failed. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Admin sign in" subtitle="Sign in to manage products, events and customer requests.">
      <form onSubmit={handleSubmit} noValidate className="space-y-5" aria-label="Admin sign in">
        {error && <AuthAlert kind="error">{error}</AuthAlert>}
        <AuthField id="signin-email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" autoFocus error={fieldErrors.email} />
        <AuthField id="signin-password" label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" error={fieldErrors.password} />
        <AuthButton busy={loading} busyLabel="Signing in...">Sign in</AuthButton>
        <p className="text-center">
          <a href="/admin/forgot-password/" className={authLinkClass}>Forgot password?</a>
        </p>
      </form>
    </AuthShell>
  );
}

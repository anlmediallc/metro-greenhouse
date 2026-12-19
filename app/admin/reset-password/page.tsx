import type { Metadata } from 'next';
import { AuthAlert, AuthShell, authLinkClass } from '../../../components/admin/AuthUi';
import ResetPasswordForm from './ResetPasswordForm';

export const dynamic = 'force-dynamic';

// The token in the URL must not leak through the Referer header.
export const metadata: Metadata = { title: 'Reset password', referrer: 'no-referrer', robots: { index: false, follow: false } };

const RESET_LINK_PATTERN = /^[A-Za-z0-9_\-]{8,512}$/;

// Rendering this page never consumes the token; only the explicit form submit does.
export default function ResetPasswordPage({ searchParams }: { searchParams: { token_hash?: string; type?: string } }) {
  const token = typeof searchParams.token_hash === 'string' ? searchParams.token_hash : '';
  const valid = searchParams.type === 'recovery' && RESET_LINK_PATTERN.test(token);
  return (
    <AuthShell title="Choose a new password" subtitle={valid ? 'Use a long, unique password that you do not use anywhere else.' : undefined}>
      {valid ? (
        <ResetPasswordForm tokenHash={token} />
      ) : (
        <div className="space-y-4">
          <AuthAlert kind="error">This reset link is invalid or has expired.</AuthAlert>
          <a href="/admin/forgot-password/" className={authLinkClass}>Request a new reset link</a>
        </div>
      )}
    </AuthShell>
  );
}

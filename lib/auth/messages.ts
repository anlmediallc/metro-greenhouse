// User-facing auth messages. Kept out of the route files because Next.js route modules may export only HTTP handlers and route config.
export const SIGNIN_FAILED_MESSAGE = 'Invalid email or password.';
export const SIGNIN_UNAVAILABLE_MESSAGE = 'Sign-in is temporarily unavailable. Please try again later.';
export const FORGOT_PASSWORD_MESSAGE = 'If an account exists for that email, a password reset link has been sent.';
export const RESET_INVALID_LINK_MESSAGE = 'This reset link is invalid or has expired. Request a new one.';
export const RESET_REJECTED_MESSAGE = 'The password could not be updated. Choose a different, stronger password.';
export const RESET_UNAVAILABLE_MESSAGE = 'Password reset is temporarily unavailable. Please try again later.';
export const RESET_REVOKE_FAILED_MESSAGE = 'Your password was changed, but other sessions could not be signed out. Sign in again and contact the site owner.';
export const MIN_PASSWORD_LENGTH = 12;

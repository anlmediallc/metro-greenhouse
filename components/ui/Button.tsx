import React, { forwardRef } from 'react';
import { cn } from './utils';

export type ButtonVariant = 'brass' | 'burgundy' | 'outline' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingLabel?: string;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  brass: 'bg-[var(--color-brass)] text-[var(--color-obsidian)] border border-transparent',
  burgundy: 'bg-[var(--color-forest)] text-[var(--color-white)] border border-[var(--color-red)]',
  outline: 'bg-transparent text-[var(--color-ivory)] border border-[var(--color-border)]',
  ghost: 'bg-transparent text-[var(--color-ivory)] border border-transparent',
  destructive: 'bg-[var(--color-destructive)] text-white border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'text-sm px-3 py-1.5 rounded-md',
  md: 'text-sm px-4 py-2 rounded-md',
  lg: 'text-base px-6 py-3 rounded-md',
};

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      className,
      variant = 'brass',
      size = 'md',
      loading = false,
      loadingLabel = 'Loading',
      leadingIcon,
      trailingIcon,
      type,
      disabled,
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;

    const classes = cn(
      'inline-flex items-center justify-center gap-2 transition-all font-medium focus:outline-none',
      sizeClasses[size],
      variantClasses[variant],
      isDisabled ? 'opacity-60 cursor-not-allowed' : 'hover:brightness-95 active:scale-99',
      className,
    );

    return (
      <button
        ref={ref}
        type={type || 'button'}
        className={classes}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <Spinner />
            <span className="sr-only">{loadingLabel}</span>
            <span aria-hidden>{children}</span>
          </span>
        ) : (
          <>
            {leadingIcon && <span className="flex items-center">{leadingIcon}</span>}
            {children}
            {trailingIcon && <span className="flex items-center">{trailingIcon}</span>}
          </>
        )}
      </button>
    );
  },
);

Button.displayName = 'Button';

export default Button;

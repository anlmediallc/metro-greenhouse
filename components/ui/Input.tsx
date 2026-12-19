import React, { forwardRef } from 'react';
import { cn } from './utils';

export type InputType = 'text' | 'email' | 'tel' | 'number' | 'search' | 'password';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  type?: InputType;
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid, 'aria-invalid': ariaInvalid, ...props }, ref) => {
    const base = 'w-full rounded-md bg-[var(--color-charcoal)] text-[var(--color-ivory)] placeholder:opacity-60';
    const state = invalid
      ? 'ring-2 ring-[var(--color-destructive)]'
      : 'focus:ring-2 focus:ring-[var(--color-brass)]';
    return (
      <input
        ref={ref}
        {...props}
        className={cn(base, state, 'px-3 py-2 text-sm', className)}
        aria-invalid={invalid === undefined ? ariaInvalid : invalid || undefined}
      />
    );
  },
);

Input.displayName = 'Input';

export default Input;

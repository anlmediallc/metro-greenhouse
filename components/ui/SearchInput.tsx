// This component uses client-side hooks (useRef/useId) and must be a Client Component
 'use client';

import React, { forwardRef, useId, useRef, useEffect, useState } from 'react';
import Input from './Input';
import { cn } from './utils';
type BaseProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  loading?: boolean;
  clearAriaLabel?: string;
};

type WithLabel = BaseProps & { label: string; ariaLabel?: string };
type WithAriaLabel = BaseProps & { label?: undefined; ariaLabel: string };

export type SearchInputProps = WithLabel | WithAriaLabel;

const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      label,
      ariaLabel,
      loading,
      clearAriaLabel = 'Clear search',
      id: idProp,
      className,
      value,
      defaultValue,
      onChange,
      onInput,
      name,
      placeholder,
      disabled,
      readOnly,
      'aria-describedby': ariaDescribedBy,
    },
    forwardedRef
  ) => {
    const id = useId();
    const localRef = useRef<HTMLInputElement | null>(null);
    const prevLoadingRef = useRef<boolean>(false);
    const [announce, setAnnounce] = useState(false);

    useEffect(() => {
      // Announce only when loading transitions from false -> true
      if (loading && !prevLoadingRef.current) {
        setAnnounce(true);
        const t = setTimeout(() => setAnnounce(false), 1500);
        return () => clearTimeout(t);
      }
      prevLoadingRef.current = !!loading;
      return undefined;
    }, [loading]);

    const setRefs = (el: HTMLInputElement | null) => {
      localRef.current = el;
      if (!forwardedRef) return;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else (forwardedRef as React.MutableRefObject<HTMLInputElement | null>).current = el;
    };

    const currentValue = typeof value !== 'undefined' ? String(value) : localRef.current?.value ?? String(defaultValue ?? '');
    const showClear = currentValue.length > 0;

    const handleClear = () => {
      if (localRef.current) {
        localRef.current.value = '';
        localRef.current.dispatchEvent(new Event('input', { bubbles: true }));
        localRef.current.focus();
      }
    };

    const inputId = idProp ?? `search-${id}`;

    return (
      label ? (
        <label htmlFor={inputId} className="flex flex-col gap-1">
          <span className="text-sm font-medium">{label}</span>
          <div className={cn('relative flex items-center gap-2', className)}>
            <span className="absolute left-3 text-[var(--color-muted)]" aria-hidden={true}>
              🔍
            </span>
            <Input
              ref={setRefs}
              id={inputId}
              className={cn('pl-10', className)}
              aria-label={ariaLabel}
              value={value}
              defaultValue={defaultValue}
              name={name}
              placeholder={placeholder}
              disabled={disabled}
              readOnly={readOnly}
              onChange={onChange}
              onInput={onInput}
              aria-describedby={ariaDescribedBy}
              type="search"
            />

            {loading ? (
              <>
                <span className="ml-2 text-sm text-[var(--color-muted)]" aria-hidden={true}>
                  Loading…
                </span>
                {announce && (
                  <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
                    Searching
                  </span>
                )}
              </>
            ) : (
              showClear && !disabled && !readOnly && (
                <button
                  type="button"
                  aria-label={clearAriaLabel}
                  onClick={handleClear}
                  className="absolute right-2"
                >
                  ✖
                </button>
              )
            )}
          </div>
        </label>
      ) : (
        <div className={cn('relative flex items-center gap-2', className)}>
          <span className="absolute left-3 text-[var(--color-muted)]" aria-hidden={true}>
            🔍
          </span>
          <Input
            ref={setRefs}
            id={inputId}
            className={cn('pl-10', className)}
            aria-label={ariaLabel}
            value={value}
            defaultValue={defaultValue}
            name={name}
            placeholder={placeholder}
            disabled={disabled}
            readOnly={readOnly}
            onChange={onChange}
            onInput={onInput}
            aria-describedby={ariaDescribedBy}
            type="search"
          />

          {loading ? (
            <>
              <span className="ml-2 text-sm text-[var(--color-muted)]" aria-hidden={true}>
                Loading…
              </span>
              {announce && (
                <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
                  Searching
                </span>
              )}
            </>
          ) : (
            showClear && !disabled && !readOnly && (
              <button
                type="button"
                aria-label={clearAriaLabel}
                onClick={handleClear}
                className="absolute right-2"
              >
                ✖
              </button>
            )
          )}
        </div>
      )
    );
  }
);

SearchInput.displayName = 'SearchInput';

export default SearchInput;

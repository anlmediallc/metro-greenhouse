import React from 'react';

function mergeDescribedBy(existing: string | undefined, ...ids: Array<string | undefined>) {
  const parts = new Set<string>();
  if (existing) {
    existing.split(/\s+/).filter(Boolean).forEach((p) => parts.add(p));
  }
  ids.filter(Boolean).forEach((id) => parts.add(id as string));
  return Array.from(parts).join(' ') || undefined;
}

export default function FormField({
  id: idProp,
  label,
  hint,
  required,
  error,
  children,
}: {
  id?: string;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  required?: boolean;
  error?: React.ReactNode;
  children: React.ReactNode;
}) {
  const reactId = React.useId();
  const id = idProp || `field-${reactId}`;

  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  // If single valid React element child, clone and apply accessibility attrs to that control
  let control: React.ReactNode = children;
  let finalChildId = id;

  const onlyChild = React.Children.count(children) === 1 ? React.Children.toArray(children)[0] : null;

  if (React.isValidElement(onlyChild)) {
  const childEl = onlyChild as React.ReactElement<unknown>;
  // Narrow props for safe access without using `any`
  const childPropsObj = (childEl.props || {}) as Record<string, unknown>;
  // preserve existing id on child if present
  const childId = (childPropsObj.id as string) || id;
  finalChildId = childId;

  const existingDescribedBy: string | undefined = (childPropsObj['aria-describedby'] as string) || undefined;
    const merged = mergeDescribedBy(existingDescribedBy, hint ? hintId : undefined, error ? errorId : undefined);

    const childProps: Record<string, unknown> = {
      id: childId,
      'aria-describedby': merged,
      'aria-invalid': error ? true : undefined,
    };

    // Preserve other props by shallow merging
  control = React.cloneElement(childEl, { ...(childPropsObj as Record<string, unknown>), ...childProps } as Record<string, unknown>);
  } else {
    // Fallback: not a single element — keep original children, but this is less ideal for a11y
    control = children;
  }

  return (
    <div className="mb-4">
      {label && (
        <label htmlFor={finalChildId} className="mb-1 block text-sm font-medium">
          {label} {required && <span aria-hidden className="text-destructive">*</span>}
        </label>
      )}
      <div>{control}</div>
      {hint && (
        <p id={hintId} className="text-xs mt-1 text-[var(--color-muted)]">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs mt-1 text-[var(--color-destructive)]">
          {error}
        </p>
      )}
    </div>
  );
}

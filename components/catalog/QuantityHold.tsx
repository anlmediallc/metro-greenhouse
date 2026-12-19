'use client';

import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import HoldTrigger from '../ui/HoldTrigger';

export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 100;

export default function QuantityHold({
  productId,
  productName,
  unavailable = false,
  requestsEnabled = false,
}: {
  productId: string;
  productName: string;
  unavailable?: boolean;
  requestsEnabled?: boolean;
}) {
  const [quantity, setQuantity] = useState(MIN_QUANTITY);
  const stepClass = 'p-3 text-[var(--color-muted)] hover:text-[var(--color-ivory)] disabled:opacity-40';

  return (
    <div className="flex flex-wrap items-start gap-4">
      <div className="flex items-center border border-[var(--color-border)]" role="group" aria-label="Quantity">
        <button
          type="button"
          className={stepClass}
          aria-label="Decrease quantity"
          disabled={quantity <= MIN_QUANTITY}
          onClick={() => setQuantity((q) => Math.max(MIN_QUANTITY, q - 1))}
        >
          <Minus size={14} aria-hidden="true" />
        </button>
        <span className="min-w-[3rem] px-3 text-center text-sm text-[var(--color-ivory)]" aria-live="polite" data-testid="quantity-value">
          {quantity}
        </span>
        <button
          type="button"
          className={stepClass}
          aria-label="Increase quantity"
          disabled={quantity >= MAX_QUANTITY}
          onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
        >
          <Plus size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-col gap-2">
        <HoldTrigger
          productId={productId}
          productName={productName}
          unavailable={unavailable}
          requestsEnabled={requestsEnabled}
          defaultQuantity={quantity}
        />
      </div>
    </div>
  );
}

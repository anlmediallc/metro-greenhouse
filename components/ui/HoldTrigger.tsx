'use client';

import React from 'react';
import HoldModal from './HoldModal';
import Button, { ButtonSize } from './Button';
import { getCustomerRequestAvailability } from '../../lib/customerFlow';

export default function HoldTrigger({
  productId,
  productName,
  unavailable = false,
  requestsEnabled = false,
  size = 'md',
  defaultQuantity = 1,
}: {
  productId: string;
  productName: string;
  unavailable?: boolean;
  requestsEnabled?: boolean;
  size?: ButtonSize;
  defaultQuantity?: number;
}) {
  const [open, setOpen] = React.useState(false);
  const availability = getCustomerRequestAvailability(productId, requestsEnabled);
  const message = unavailable
    ? 'This product is currently unavailable for hold requests.'
    : availability.message;

  return (
    <>
      <Button
        variant="outline"
        size={size}
        onClick={() => setOpen(true)}
        disabled={unavailable || !availability.enabled}
        aria-describedby={message ? `hold-disabled-${productId}` : undefined}
        aria-haspopup="dialog"
        aria-controls="hold-modal-title"
      >
        Request hold
      </Button>
      {message && <p id={`hold-disabled-${productId}`} className="text-sm text-[var(--color-muted)]">{message}</p>}
      <HoldModal
        open={open}
        onClose={() => setOpen(false)}
        productId={productId}
        productName={productName}
        requestsEnabled={requestsEnabled}
        defaultQuantity={defaultQuantity}
      />
    </>
  );
}

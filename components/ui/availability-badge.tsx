import React from 'react';

export type Availability = 'available' | 'limited' | 'call' | 'unavailable';

export function AvailabilityBadge({
  availability = 'available',
  live = false,
}: {
  availability?: Availability;
  live?: boolean;
}) {
  const textMap: Record<Availability, string> = {
    available: 'Available',
    limited: 'Limited stock',
    call: 'Call to confirm',
    unavailable: 'Temporarily unavailable',
  };

  const ariaLive: 'polite' | 'assertive' | 'off' | undefined = live ? 'polite' : undefined;

  return (
    <span aria-live={ariaLive} className="inline-flex items-center text-sm font-medium">
      {textMap[availability]}
    </span>
  );
}

export default AvailabilityBadge;

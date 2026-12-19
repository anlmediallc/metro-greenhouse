import type EventUI from '../../types/event';
import type { EventRow } from '../../types/database/event-row';
import { toPublicImageSource } from './imagePath';

export function mapEventRowToUI(row: EventRow): EventUI {
  const startAt = row.start_at ? new Date(row.start_at) : undefined;
  const endAt = row.end_at ? new Date(row.end_at) : startAt;
  const validStartAt = startAt && !Number.isNaN(startAt.getTime()) ? startAt : undefined;
  const validEndAt = endAt && !Number.isNaN(endAt.getTime()) ? endAt : undefined;
  const spotsRemaining = row.capacity == null ? undefined : Math.max(row.capacity - row.seats_reserved, 0);
  const isFull = row.is_full || spotsRemaining === 0;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    shortDescription: row.short_description ?? undefined,
    location: row.location ?? undefined,
    dateISO: validStartAt?.toISOString().slice(0, 10),
    time: validStartAt?.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }),
    capacityLabel: isFull
      ? 'Sold out'
      : spotsRemaining === undefined
        ? undefined
        : `${spotsRemaining} ${spotsRemaining === 1 ? 'spot' : 'spots'} left`,
    age21plus: row.age_21_plus,
    isPast: validEndAt ? validEndAt.getTime() < Date.now() : false,
    imageSrc: toPublicImageSource(row.image_path),
    imageAlt: row.image_alt ?? undefined,
  };
}

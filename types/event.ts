export interface EventUI {
  id: string;
  slug: string;
  imageSrc?: string;
  imageAlt?: string;
  dateISO?: string; // YYYY-MM-DD
  time?: string; // user-facing time text
  title: string;
  shortDescription?: string;
  location?: string;
  capacityLabel?: string; // e.g., 'Sold out' or '12 spots left'
  age21plus?: boolean;
  isPast?: boolean;
}

export default EventUI;

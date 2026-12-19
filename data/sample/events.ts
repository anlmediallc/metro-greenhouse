import type EventUI from '../../types/event';

// Temporary sample event fixtures for design review only.
// Location: next-app/data/sample/events.ts

const events: EventUI[] = [
  {
    id: 'e1',
    slug: 'tasting-1',
    title: 'Cigar Tasting Night',
    dateISO: '2026-09-01',
    time: '7:00 PM',
    shortDescription: 'An evening of fine smoke and conversation',
    location: 'Prince Optimo',
    capacityLabel: '12 spots left',
    age21plus: true
  },
  {
    id: 'e2',
    slug: 'past-event',
    title: 'Past Event',
    dateISO: '2025-12-01',
    time: '6:00 PM',
    shortDescription: 'A previous event used to demo past state',
    location: 'Prince Optimo',
    capacityLabel: 'Event passed',
    isPast: true
  },
  {
    id: 'e3',
    slug: 'full-event',
    title: 'Sold Out Event',
    dateISO: '2026-10-15',
    time: '8:00 PM',
    shortDescription: 'A sold out special release tasting',
    location: 'Prince Optimo',
    capacityLabel: 'Sold out',
    isPast: false
  }
];

export default events;

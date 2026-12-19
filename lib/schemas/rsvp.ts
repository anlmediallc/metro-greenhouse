import { z } from 'zod';

export const RSVPSchema = z.object({
  eventId: z.string().min(1),
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  seats: z.number().int().min(1).max(20).optional().default(1)
});

export type RSVPInput = z.infer<typeof RSVPSchema>;

export default RSVPSchema;

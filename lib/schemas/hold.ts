import { z } from 'zod';

export const HoldRequestSchema = z.object({
  productId: z.string().min(1),
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  quantity: z.number().int().min(1).max(100).optional().default(1),
  pickupWindow: z.string().optional().nullable(),
  notes: z.string().optional().nullable()
});

export type HoldRequestInput = z.infer<typeof HoldRequestSchema>;

export default HoldRequestSchema;

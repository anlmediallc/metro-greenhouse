import { z } from 'zod';

const slug = z
  .string()
  .trim()
  .min(1, 'Slug is required')
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens');

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer`)
    .optional()
    .transform((v) => (v ? v : undefined));

export const PRODUCT_STATUSES = ['draft', 'published', 'archived'] as const;
export const PRODUCT_AVAILABILITY = ['available', 'limited', 'call', 'unavailable'] as const;
export const PRODUCT_STRENGTHS = ['mild', 'medium', 'medium-full', 'full'] as const;
export const EVENT_STATUSES = ['draft', 'published', 'cancelled'] as const;

export const productFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(160),
    slug,
    brand_id: optionalText(64),
    short_description: optionalText(300),
    description: optionalText(5000),
    origin: optionalText(120),
    strength: z.enum(PRODUCT_STRENGTHS).optional().or(z.literal('').transform(() => undefined)),
    size: optionalText(80),
    price: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || /^\d+(\.\d{1,2})?$/.test(v), 'Enter a price like 12.50'),
    call_for_price: z.boolean(),
    availability: z.enum(PRODUCT_AVAILABILITY),
    status: z.enum(PRODUCT_STATUSES),
    is_new: z.boolean(),
    staff_pick: z.boolean(),
    limited_release: z.boolean(),
  })
  .refine((v) => !(v.call_for_price && v.price), {
    path: ['price'],
    message: 'Remove the price or turn off "Call for price"',
  });

export const brandFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  slug,
  description: optionalText(2000),
});

export const eventFormSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(160),
    slug,
    short_description: optionalText(300),
    description: optionalText(5000),
    start_at: z.string().trim().optional(),
    end_at: z.string().trim().optional(),
    location: optionalText(200),
    capacity: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || /^\d+$/.test(v), 'Capacity must be a whole number'),
    status: z.enum(EVENT_STATUSES),
    age_21_plus: z.boolean(),
    featured: z.boolean(),
  })
  .refine((v) => !v.start_at || !v.end_at || new Date(v.end_at) >= new Date(v.start_at), {
    path: ['end_at'],
    message: 'End must not be before start',
  })
  .refine((v) => v.status !== 'published' || !!v.start_at, {
    path: ['start_at'],
    message: 'A start time is required to publish an event',
  });

export type FieldErrors = Record<string, string>;

export function collectErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

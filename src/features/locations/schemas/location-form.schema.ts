import { BOOKING_LOCATION_CODE_PATTERN } from '@/shared/shipments/booking-reference-format';
import { z } from 'zod';

const nonEmpty255 = z.string().min(1, 'Required').max(255);
const locationCode = z
  .string()
  .trim()
  .toUpperCase()
  .refine(
    (value) => !value || BOOKING_LOCATION_CODE_PATTERN.test(value),
    'Enter exactly two letters',
  )
  .optional();

export const createLocationSchema = z.object({
  name: nonEmpty255,
  locationCode,
  telephone: z.string().trim().max(30, 'Telephone must be at most 30 characters'),
  canSend: z.boolean(),
  canReceive: z.boolean(),
  usePickupQueue: z.boolean(),
  branchId: nonEmpty255,
});

export const editLocationSchema = z.object({
  migrateBookingPrefix: z.boolean().optional(),
  name: nonEmpty255,
  locationCode,
  telephone: z.string().trim().max(30, 'Telephone must be at most 30 characters'),
  canSend: z.boolean(),
  canReceive: z.boolean(),
  usePickupQueue: z.boolean(),
});

export type CreateLocationFormValues = z.infer<typeof createLocationSchema>;
export type EditLocationFormValues = z.infer<typeof editLocationSchema>;

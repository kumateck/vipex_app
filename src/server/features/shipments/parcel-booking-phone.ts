import { sql, type SQLWrapper } from 'drizzle-orm';
import { parcels } from '@/db/schemas';

export type ParcelPhoneRole = 'sender' | 'receiver' | 'secondReceiver';

export function parcelBookingPhone(
  role: ParcelPhoneRole | SQLWrapper,
  fallback: SQLWrapper,
  slot: 0 | 1 = 0,
  overrides: SQLWrapper = parcels.bookingPhoneOverrides,
) {
  // Roles are fixed for literal projections. Some handover queries select the role in SQL.
  const key = typeof role === 'string' ? sql`cast(${role} as text)` : role;
  return sql<
    string | null
  >`coalesce(${overrides}->${key}->>${sql`cast(${slot} as integer)`}, ${fallback})`;
}

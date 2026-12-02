export const BOOKING_REFERENCE_POOL_SIZE = 2_600_000;

// Include historical reservations that occupy a slot in the current format.
export const bookingReferenceCapacityQuery = `
  select left(code, 3) as prefix, substr(code, 4, 1) as month_code,
    count(*)::int as issued, ${BOOKING_REFERENCE_POOL_SIZE} - count(*)::int as remaining
  from booking_references
  where code ~ '^[A-Z]{3}[1-9OND][0-9]{5}[A-Z]$'
  group by left(code, 3), substr(code, 4, 1)
`;

export const bookingPrefixCapacityQuery = `
  select left(prefix, 1) as branch_code, count(*)::int as assigned,
    676 - count(*)::int as remaining
  from booking_location_prefixes
  group by left(prefix, 1)
`;

export const bookingReferenceCapacityWarning = 520_000;
export const bookingPrefixCapacityWarning = 135;

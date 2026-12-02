import { randomInt } from 'node:crypto';
import { BOOKING_REFERENCE_PATTERN } from '@/shared/shipments/booking-reference-format';

const accraMonth = new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'Africa/Accra' });
const monthCodes = '123456789OND';

export function getBookingMonthCode(at: Date) {
  const code = monthCodes[Number(accraMonth.format(at)) - 1];
  if (!code) throw new Error('Booking timestamp has no month code');
  return code;
}

export function generateBookingReference(prefix: string, at: Date) {
  const digits = randomInt(100_000).toString().padStart(5, '0');
  const letter = String.fromCharCode(65 + randomInt(26));
  const code = prefix + getBookingMonthCode(at) + digits + letter;
  if (!BOOKING_REFERENCE_PATTERN.test(code)) throw new Error('Invalid booking prefix');
  return code;
}

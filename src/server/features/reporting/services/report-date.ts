import { BadRequest } from '@/server/utils/http-error';

export function parseDateInput(value: string, endOfDay = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw BadRequest('Invalid date');
  }

  if (value.length <= 10) {
    if (endOfDay) {
      date.setHours(23, 59, 59, 999);
    } else {
      date.setHours(0, 0, 0, 0);
    }
  }

  return date;
}

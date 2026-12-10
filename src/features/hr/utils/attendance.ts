/** `YYYY-MM-DD` in local time, the format the attendance API expects for `from` and `to`. */
export function toDateParam(date?: Date) {
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Today as the page always defaulted it (UTC date, as before). */
export function todayDateParam() {
  return new Date().toISOString().slice(0, 10);
}

export function fromDateParam(value: string) {
  return value ? new Date(`${value}T00:00:00`) : undefined;
}

/** `125` → `2h 5m`; zero or missing → `-`. */
export function formatMinutes(minutes?: number | null) {
  const total = Number(minutes ?? 0);
  if (!total) return '-';
  return `${Math.floor(total / 60)}h ${total % 60}m`;
}

export function formatClockTime(value?: string | null) {
  return value ? new Date(value).toLocaleTimeString() : '-';
}

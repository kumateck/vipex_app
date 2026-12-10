/** Trip status update types, in API order. */
export const TRIP_UPDATE_OPTIONS = [
  { value: '0', label: 'En Route' },
  { value: '1', label: 'At Pickup' },
  { value: '2', label: 'At Dropoff' },
  { value: '3', label: 'Delayed' },
  { value: '4', label: 'Stopped' },
] as const;

/** Status update label; unknown values read "Stopped", as the old detail page did. */
export const tripUpdateLabel = (value: number) =>
  TRIP_UPDATE_OPTIONS.find((option) => Number(option.value) === value)?.label ?? 'Stopped';

export const checkEventLabel = (value: number) =>
  value === 0 ? 'Check-in' : value === 1 ? 'Check-out' : 'Event';

export const OVERSPEED_KPH = 90;

/** Number from a text input, or null when empty or not a number. */
export function toNumberOrNull(value: string) {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

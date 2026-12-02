export const BOOKING_LOCATION_CODE_PATTERN = /^[A-Z]{2}$/;
export const BOOKING_REFERENCE_PATTERN = /^[A-Z]{3}[1-9OND][0-9]{5}[A-Z]$/;

export function getBookingBranchCode(name: string): string | null {
  return name.normalize('NFKD').toUpperCase().match(/[A-Z]/)?.[0] ?? null;
}

export function getBookingLocationCodeCandidates(name: string): string[] {
  const words = name
    .normalize('NFKD')
    .replace(/\p{Mark}/gu, '')
    .toUpperCase()
    .match(/[A-Z]+/g);
  const first = words?.[0]?.[0];
  if (!words || !first) return [];
  const initials = words.slice(1).map((word) => word[0]);
  const letters = words.join('').slice(1);
  return [...new Set([...initials, ...letters].map((letter) => first + letter))];
}

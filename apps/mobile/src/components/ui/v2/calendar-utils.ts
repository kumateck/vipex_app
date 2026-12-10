/** Date keys are local calendar days written as YYYY-MM-DD. */
export type DateKey = string;

const pad = (n: number) => String(n).padStart(2, '0');

export function dateKeyOf(year: number, monthIndex: number, day: number): DateKey {
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

export function parseDateKey(
  key: string,
): { year: number; monthIndex: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const check = new Date(year, monthIndex, day);
  if (check.getFullYear() !== year || check.getMonth() !== monthIndex || check.getDate() !== day) {
    return null;
  }
  return { year, monthIndex, day };
}

export function todayKey(now = new Date()): DateKey {
  return dateKeyOf(now.getFullYear(), now.getMonth(), now.getDate());
}

/** The month after (diff 1) or before (diff -1) a year and month. */
export function shiftMonth(year: number, monthIndex: number, diff: number) {
  const d = new Date(year, monthIndex + diff, 1);
  return { year: d.getFullYear(), monthIndex: d.getMonth() };
}

/**
 * The days of a month laid out in weeks starting on Monday; empty cells are null.
 * Always whole weeks, so every row has seven cells.
 */
export function monthGrid(year: number, monthIndex: number): (DateKey | null)[][] {
  const first = new Date(year, monthIndex, 1);
  const days = new Date(year, monthIndex + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells: (DateKey | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= days; day += 1) cells.push(dateKeyOf(year, monthIndex, day));
  while (cells.length % 7) cells.push(null);
  const weeks: (DateKey | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** Whether a day may be picked, given optional inclusive bounds. Keys compare as text. */
export function isWithin(key: DateKey, min?: DateKey | null, max?: DateKey | null) {
  return (!min || key >= min) && (!max || key <= max);
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function monthLabel(year: number, monthIndex: number) {
  return `${MONTHS[monthIndex]} ${year}`;
}

/** "Mon 7 Dec 2026" for a valid key, or the key itself. */
export function formatDateKey(key: DateKey) {
  const parsed = parseDateKey(key);
  if (!parsed) return key;
  const d = new Date(parsed.year, parsed.monthIndex, parsed.day);
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
  return `${weekday} ${parsed.day} ${MONTHS[parsed.monthIndex].slice(0, 3)} ${parsed.year}`;
}

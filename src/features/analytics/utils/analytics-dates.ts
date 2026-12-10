const DAY_PATTERN = /^(\d{4}-\d{2}-\d{2})(?::(\d{4}-\d{2}-\d{2}))?$/;

function localDay(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function daysAgo(now: Date, days: number) {
  const date = new Date(now);
  date.setDate(date.getDate() - days);
  return localDay(date);
}

/** Turns the filter's range value (today, last_7_days, last_30_days, from:to) into report dates. */
export function resolveAnalyticsDates(range: string | undefined, now = new Date()) {
  const today = localDay(now);
  if (range === 'last_7_days') return { from: daysAgo(now, 6), to: today };
  if (range === 'last_30_days') return { from: daysAgo(now, 29), to: today };
  const match = range ? DAY_PATTERN.exec(range) : null;
  if (match?.[1]) return { from: match[1], to: match[2] ?? match[1] };
  return { from: today, to: today };
}

/** Label for the range badge. */
export function analyticsRangeLabel(range: string | undefined) {
  if (range === 'last_7_days') return 'Last 7 days';
  if (range === 'last_30_days') return 'Last 30 days';
  const { from, to } = resolveAnalyticsDates(range);
  if (range && DAY_PATTERN.test(range)) return from === to ? from : `${from} to ${to}`;
  return 'Today';
}

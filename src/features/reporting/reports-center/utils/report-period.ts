export interface ReportPeriod {
  label: string;
  from: string;
  to: string;
}

/** One-click report periods, as `YYYY-MM-DD` ranges in GMT (Ghana time). */
export function reportPeriods(now = new Date()): ReportPeriod[] {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const date = now.getUTCDate();
  const day = (y: number, m: number, d: number) =>
    new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
  const today = day(year, month, date);
  const yesterday = day(year, month, date - 1);
  return [
    { label: 'Today', from: today, to: today },
    { label: 'Yesterday', from: yesterday, to: yesterday },
    { label: 'This month', from: day(year, month, 1), to: day(year, month + 1, 0) },
    { label: 'Last month', from: day(year, month - 1, 1), to: day(year, month, 0) },
  ];
}

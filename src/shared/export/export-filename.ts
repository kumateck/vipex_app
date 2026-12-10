const pad = (value: number) => String(value).padStart(2, '0');
const isoDay = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** "Daily Cashier Sales" → "daily-cashier-sales". */
export function slugifyFilename(name: string) {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'report'
  );
}

/**
 * A dated export filename: "daily-cashier-sales-2026-12-01-to-2026-12-10.csv" for a period, or
 * "daily-cashier-sales-2026-12-10.csv" (today, local time) without one. Names that already end in
 * the extension are kept as they are.
 */
export function exportFilename(
  name: string,
  options: { from?: string | null; to?: string | null; extension?: string; today?: Date } = {},
) {
  const extension = options.extension ?? 'csv';
  if (name.toLowerCase().endsWith(`.${extension}`)) return name;
  const slug = slugifyFilename(name);
  const { from, to } = options;
  if (from && to && from !== to) return `${slug}-${from}-to-${to}.${extension}`;
  if (from || to) return `${slug}-${from ?? to}.${extension}`;
  return `${slug}-${isoDay(options.today ?? new Date())}.${extension}`;
}

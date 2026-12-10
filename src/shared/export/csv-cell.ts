/** A plain number as people type it in a report: -1,234.50 or 12. */
const PLAIN_NUMBER = /^-?\d{1,3}(,\d{3})*(\.\d+)?$|^-?\d+(\.\d+)?$/;
/** A money amount as the app shows it: "GHS 1,234.50", "GH₵ -20.00", "-GHS 5.00". */
const MONEY = /^(-?)\s*(GHS|GH₵|₵)\s*(-?)([\d,]+(?:\.\d+)?)$/;
/** First characters that make Excel, Sheets and LibreOffice read a cell as a formula. */
const FORMULA_START = /^[=+\-@\t\r]/;

export type CsvValue = string | number | null | undefined;

/**
 * One CSV cell (RFC 4180). Numbers are written as they are. Text that a spreadsheet would run as a
 * formula (it starts with =, +, -, @, tab or carriage return) gets a leading apostrophe, unless it
 * is a plain number such as "-20.00". Text with a comma, quote, line break or edge space is quoted.
 */
export function escapeCsvCell(value: CsvValue): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let text = value;
  if (FORMULA_START.test(text) && !PLAIN_NUMBER.test(text.trim())) text = `'${text}`;
  if (/[",\r\n]/.test(text) || text !== text.trim()) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

/**
 * Reads a money or number cell as the number a spreadsheet can add up: "GHS 1,234.50" → "1234.50",
 * "1,200" → "1200". Returns null for anything else, so labels and dates stay as they are.
 */
export function readCsvNumber(value: CsvValue): { value: string; currency: string | null } | null {
  if (typeof value === 'number')
    return Number.isFinite(value) ? { value: String(value), currency: null } : null;
  if (!value) return null;
  const text = value.trim();
  const money = MONEY.exec(text);
  if (money) {
    const negative = money[1] === '-' || money[3] === '-';
    return {
      value: `${negative ? '-' : ''}${(money[4] ?? '').replaceAll(',', '')}`,
      currency: 'GHS',
    };
  }
  if (PLAIN_NUMBER.test(text)) return { value: text.replaceAll(',', ''), currency: null };
  return null;
}

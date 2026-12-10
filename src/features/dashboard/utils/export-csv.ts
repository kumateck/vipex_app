import { downloadCsvDocument, type CsvDocument, type CsvValue } from '@/shared/export';

/**
 * Saves one table as CSV through the shared exporter (byte order mark, CRLF, formula guard).
 * Pass `document` for a title and metadata block above the table, and `plainNumbers` to write
 * amounts such as "GHS 1,234.50" as numbers.
 */
export function downloadCsv(
  filename: string,
  headers: string[],
  rows: CsvValue[][],
  document: Omit<CsvDocument, 'sections'> = {},
) {
  downloadCsvDocument(filename, { ...document, sections: [{ headers, rows }] });
}

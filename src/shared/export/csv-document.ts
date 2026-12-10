import { escapeCsvCell, readCsvNumber, type CsvValue } from './csv-cell';

export type CsvSection = {
  /** Written as its own row above the section when the file has more than one section. */
  heading?: string;
  headers: string[];
  rows: CsvValue[][];
};

export type CsvDocument = {
  /** Report name, written in the first row when given. */
  title?: string;
  /** Lines under the title: company, period, filters, generated at and by. Empty values are skipped. */
  meta?: Array<{ label: string; value: string | null | undefined }>;
  sections: CsvSection[];
  /**
   * Write money and number cells as plain numbers ("GHS 1,234.50" → 1234.50) so the file adds up
   * in a spreadsheet. A column whose amounts were all in GHS gets " (GHS)" added to its heading.
   */
  plainNumbers?: boolean;
};

const BOM = '﻿';
const EOL = '\r\n';

/**
 * Builds a CSV file: UTF-8 byte order mark (so Excel reads "GH₵" and accented names correctly),
 * CRLF line ends, an optional title and metadata block, then every section with a blank line
 * between sections.
 */
export function buildCsv(document: CsvDocument): string {
  const lines: CsvValue[][] = [];
  if (document.title) lines.push([document.title]);
  for (const item of document.meta ?? []) {
    if (item.value) lines.push([item.label, item.value]);
  }
  if (lines.length) lines.push([]);
  const showHeadings = document.sections.length > 1;
  document.sections.forEach((section, index) => {
    if (index > 0) lines.push([]);
    if (showHeadings && section.heading) lines.push([section.heading]);
    const prepared = document.plainNumbers ? withPlainNumbers(section) : section;
    lines.push(prepared.headers, ...prepared.rows);
  });
  return BOM + lines.map((row) => row.map(escapeCsvCell).join(',')).join(EOL) + EOL;
}

/** Turns number columns into plain numbers; a column stays text if any of its cells is not a number. */
export function withPlainNumbers(section: CsvSection): CsvSection {
  const width = Math.max(section.headers.length, ...section.rows.map((row) => row.length));
  const columns = Array.from({ length: width }, (_, column) => {
    const cells = section.rows
      .map((row) => row[column])
      .filter((cell) => cell !== '' && cell != null && cell !== '-');
    const read = cells.map(readCsvNumber);
    const numeric = cells.length > 0 && read.every(Boolean);
    const currency = numeric && read.every((cell) => cell?.currency === 'GHS') ? 'GHS' : null;
    return { numeric, currency };
  });
  return {
    heading: section.heading,
    headers: section.headers.map((header, column) =>
      columns[column]?.currency && !/\bGHS\b|GH₵/.test(header) ? `${header} (GHS)` : header,
    ),
    rows: section.rows.map((row) =>
      row.map((cell, column) => {
        if (!columns[column]?.numeric) return cell;
        if (cell === '-') return '';
        return readCsvNumber(cell)?.value ?? cell;
      }),
    ),
  };
}

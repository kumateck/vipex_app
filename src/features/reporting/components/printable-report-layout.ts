import { readCsvNumber } from '@/shared/export';

/** Tables wider than this print on landscape paper so columns are not squeezed. */
export const LANDSCAPE_FROM_COLUMNS = 8;

export type PrintOrientation = 'portrait' | 'landscape';

/** Landscape when any table has more than LANDSCAPE_FROM_COLUMNS - 1 columns. */
export function printOrientation(sections: ReadonlyArray<{ headers: string[] }>): PrintOrientation {
  return sections.some((section) => section.headers.length >= LANDSCAPE_FROM_COLUMNS)
    ? 'landscape'
    : 'portrait';
}

/** Columns whose filled cells are all numbers or amounts; they are right-aligned when printed. */
export function numericColumns(section: { headers: string[]; rows: string[][] }): boolean[] {
  return section.headers.map((_, column) => {
    const cells = section.rows.map((row) => row[column]).filter((cell) => cell && cell !== '-');
    return cells.length > 0 && cells.every((cell) => readCsvNumber(cell) !== null);
  });
}

/**
 * Print CSS: paper size and orientation, page "n of m" bottom right and the report name bottom
 * left on every page (Chromium and the desktop app), column headings repeated on each page, and
 * rows kept whole across page breaks.
 */
export function printableReportCss(options: {
  paperSize: 'Letter' | 'A4';
  orientation: PrintOrientation;
  title: string;
}) {
  const margin = options.paperSize === 'A4' ? '10mm' : '12mm';
  // CSS hex escapes for anything but plain text, so a title cannot end the string or the
  // <style> element it is printed into (for example a "</style>" in a report name).
  const footerTitle = options.title.replace(
    /[^\w .,:;()'&-]/gu,
    (char) => `\\${char.codePointAt(0)!.toString(16)} `,
  );
  return `
    @page {
      size: ${options.paperSize} ${options.orientation};
      margin: ${margin} ${margin} 14mm;
      @bottom-left { content: "${footerTitle}"; font: 9px Arial, sans-serif; color: #4b5563; }
      @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 9px Arial, sans-serif; color: #4b5563; }
    }
    @media print {
      body { margin: 0; }
      thead { display: table-header-group; }
      tfoot { display: table-footer-group; }
      tr { break-inside: avoid; }
      th, td { overflow-wrap: anywhere; }
      section { break-inside: auto; }
    }
  `;
}

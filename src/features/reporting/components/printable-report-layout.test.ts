import { describe, expect, test } from 'bun:test';
import {
  LANDSCAPE_FROM_COLUMNS,
  numericColumns,
  printOrientation,
  printableReportCss,
} from './printable-report-layout';

const headers = (count: number) => Array.from({ length: count }, (_, index) => `C${index}`);

describe('printable report layout', () => {
  test('wide tables print landscape, narrower ones portrait', () => {
    expect(printOrientation([{ headers: headers(LANDSCAPE_FROM_COLUMNS - 1) }])).toBe('portrait');
    expect(
      printOrientation([{ headers: headers(2) }, { headers: headers(LANDSCAPE_FROM_COLUMNS) }]),
    ).toBe('landscape');
  });

  test('a column is numeric only when every filled cell is a number or amount', () => {
    const section = {
      headers: ['Branch', 'Parcels', 'Revenue', 'Mixed'],
      rows: [
        ['Accra', '1,200', 'GHS 1,234.50', '12'],
        ['Kumasi', '-', 'GH₵ -20.00', 'n/a'],
      ],
    };
    expect(numericColumns(section)).toEqual([false, true, true, false]);
    expect(numericColumns({ headers: ['Empty'], rows: [['-']] })).toEqual([false]);
  });

  test('print CSS sets paper, page numbers, the title and repeated headings', () => {
    const css = printableReportCss({
      paperSize: 'A4',
      orientation: 'landscape',
      title: 'Sales "Q4"',
    });
    expect(css).toContain('A4 landscape');
    expect(css).toContain('counter(pages)');
    expect(css).toContain('table-header-group');
    expect(css).toContain('content: "Sales \\22 Q4\\22 "');
  });

  test('the footer title cannot close the style element', () => {
    const css = printableReportCss({
      paperSize: 'A4',
      orientation: 'portrait',
      title: 'a</style><b>',
    });
    expect(css).not.toContain('<');
    expect(css).toContain('a\\3c \\2f style\\3e ');
  });
});

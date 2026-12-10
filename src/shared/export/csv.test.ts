import { describe, expect, test } from 'bun:test';
import { buildCsv, escapeCsvCell, exportFilename, readCsvNumber, withPlainNumbers } from '.';

describe('escapeCsvCell', () => {
  test('quotes commas, quotes, line breaks and edge spaces', () => {
    expect(escapeCsvCell('Accra, Circle')).toBe('"Accra, Circle"');
    expect(escapeCsvCell('He said "hi"')).toBe('"He said ""hi"""');
    expect(escapeCsvCell('line\nbreak')).toBe('"line\nbreak"');
    expect(escapeCsvCell(' padded')).toBe('" padded"');
  });

  test('stops text running as a spreadsheet formula', () => {
    expect(escapeCsvCell('=HYPERLINK("http://x")')).toBe('"\'=HYPERLINK(""http://x"")"');
    expect(escapeCsvCell('+233241111111')).toBe("'+233241111111");
    expect(escapeCsvCell('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(escapeCsvCell('-cmd')).toBe("'-cmd");
  });

  test('keeps negative numbers and numbers as numbers', () => {
    expect(escapeCsvCell('-20.00')).toBe('-20.00');
    expect(escapeCsvCell(-5)).toBe('-5');
    expect(escapeCsvCell(1234.5)).toBe('1234.5');
    expect(escapeCsvCell(null)).toBe('');
    expect(escapeCsvCell(Number.NaN)).toBe('');
  });
});

describe('readCsvNumber', () => {
  test('reads money and grouped numbers', () => {
    expect(readCsvNumber('GHS 1,234.50')).toEqual({ value: '1234.50', currency: 'GHS' });
    expect(readCsvNumber('GH₵ -20.00')).toEqual({ value: '-20.00', currency: 'GHS' });
    expect(readCsvNumber('-GHS 5.00')).toEqual({ value: '-5.00', currency: 'GHS' });
    expect(readCsvNumber('1,200')).toEqual({ value: '1200', currency: null });
  });

  test('leaves labels, dates and phone numbers alone', () => {
    expect(readCsvNumber('Accra')).toBeNull();
    expect(readCsvNumber('2026-12-10')).toBeNull();
    expect(readCsvNumber('0241111111 / 0242222222')).toBeNull();
  });
});

describe('buildCsv', () => {
  test('starts with a byte order mark and uses CRLF line ends', () => {
    const csv = buildCsv({ sections: [{ headers: ['A'], rows: [['1']] }] });
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toBe('﻿A\r\n1\r\n');
  });

  test('writes the title, metadata and every section with its heading', () => {
    const csv = buildCsv({
      title: 'Daily Cashier Sales',
      meta: [
        { label: 'Company', value: 'Vipex' },
        { label: 'Branch', value: '' },
        { label: 'Period', value: '2026-12-01 to 2026-12-10' },
      ],
      sections: [
        { heading: 'Summary', headers: ['Metric', 'Value'], rows: [['Parcels', '3']] },
        { heading: 'Details', headers: ['Ref'], rows: [['VPX1']] },
      ],
    });
    expect(csv.split('\r\n')).toEqual([
      '﻿Daily Cashier Sales',
      'Company,Vipex',
      'Period,2026-12-01 to 2026-12-10',
      '',
      'Summary',
      'Metric,Value',
      'Parcels,3',
      '',
      'Details',
      'Ref',
      'VPX1',
      '',
    ]);
  });
});

describe('withPlainNumbers', () => {
  test('writes amounts as numbers and marks the currency in the heading', () => {
    const section = withPlainNumbers({
      headers: ['Branch', 'Amount', 'Parcels', 'Phone'],
      rows: [
        ['Accra', 'GHS 1,234.50', '1,200', '0241111111'],
        ['Kumasi', '-', '3', '0242222222'],
      ],
    });
    expect(section.headers).toEqual(['Branch', 'Amount (GHS)', 'Parcels', 'Phone']);
    expect(section.rows).toEqual([
      ['Accra', '1234.50', '1200', '0241111111'],
      ['Kumasi', '', '3', '0242222222'],
    ]);
  });

  test('keeps a column as text when any cell is not a number', () => {
    const section = withPlainNumbers({ headers: ['Value'], rows: [['GHS 5.00'], ['varies']] });
    expect(section.rows).toEqual([['GHS 5.00'], ['varies']]);
  });
});

describe('exportFilename', () => {
  const today = new Date(2026, 11, 10);
  test('adds the period or today to a slug', () => {
    expect(exportFilename('Daily Cashier Sales', { from: '2026-12-01', to: '2026-12-10' })).toBe(
      'daily-cashier-sales-2026-12-01-to-2026-12-10.csv',
    );
    expect(exportFilename('Sales', { from: '2026-12-10', to: '2026-12-10' })).toBe(
      'sales-2026-12-10.csv',
    );
    expect(exportFilename('Audit log', { today })).toBe('audit-log-2026-12-10.csv');
  });

  test('keeps a name that already has the extension', () => {
    expect(exportFilename('custom.csv')).toBe('custom.csv');
  });
});

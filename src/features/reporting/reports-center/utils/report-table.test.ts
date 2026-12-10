import { describe, expect, test } from 'bun:test';
import { planReportColumns, reportSortValue, toReportTableRows } from './report-table';

describe('planReportColumns', () => {
  const headers = ['Employee #', 'Name', 'Department', 'Branch', 'Status'];

  test('keeps every column on its own without groups', () => {
    expect(planReportColumns(headers).map((column) => column.header)).toEqual(headers);
  });

  test('places a group at its leftmost field and keeps line order', () => {
    const plan = planReportColumns(headers, [
      { header: 'Employee', fields: ['Name', 'Employee #', 'Department'] },
    ]);
    expect(plan.map((column) => column.header)).toEqual(['Employee', 'Branch', 'Status']);
    expect(plan[0]).toMatchObject({ grouped: true, fields: [1, 0, 2] });
    expect(plan[1]).toMatchObject({ grouped: false, fields: [3] });
  });

  test('ignores fields that are not in the headers', () => {
    const plan = planReportColumns(headers, [{ header: 'Place', fields: ['Branch', 'Missing'] }]);
    expect(plan.map((column) => column.header)).toEqual([
      'Employee #',
      'Name',
      'Department',
      'Place',
      'Status',
    ]);
    expect(plan[3]?.fields).toEqual([3]);
  });
});

describe('reportSortValue', () => {
  test('reads formatted amounts, counts and percentages as numbers', () => {
    expect(reportSortValue('GH₵1,234.50')).toBe(1234.5);
    expect(reportSortValue('-GH₵5.00')).toBe(-5);
    expect(reportSortValue('12')).toBe(12);
    expect(reportSortValue('150%')).toBe(150);
  });

  test('keeps codes and names as text and empties as undefined', () => {
    expect(reportSortValue('VPX123')).toBe('vpx123');
    expect(reportSortValue('Accra')).toBe('accra');
    expect(reportSortValue('-')).toBeUndefined();
    expect(reportSortValue('')).toBeUndefined();
  });
});

describe('toReportTableRows', () => {
  test('gives each row a stable index ID', () => {
    expect(toReportTableRows([['a'], ['b']])).toEqual([
      { id: '0', cells: ['a'] },
      { id: '1', cells: ['b'] },
    ]);
  });
});

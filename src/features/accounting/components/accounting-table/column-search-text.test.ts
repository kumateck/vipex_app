import { describe, expect, test } from 'bun:test';
import type { VxColumnDef } from '@/shared/datatable';
import { columnSearchText } from './column-search-text';

type Row = { id: string; code: string; name: string; note: string | null };

describe('columnSearchText', () => {
  test('joins accessor values and skips display-only columns', () => {
    const columns: VxColumnDef<Row>[] = [
      { accessorKey: 'code', header: 'Code' },
      { id: 'name', header: 'Name', accessorFn: (row) => `${row.name} ${row.note ?? ''}` },
      { id: 'actions', header: 'Action' },
    ];
    const text = columnSearchText(columns)({ id: '1', code: '4000', name: 'Fuel', note: 'van' });
    expect(text).toContain('4000');
    expect(text).toContain('Fuel van');
    expect(text).not.toContain('1 ');
  });

  test('ignores null accessor values', () => {
    const columns: VxColumnDef<Row>[] = [{ accessorKey: 'note', header: 'Note' }];
    expect(columnSearchText(columns)({ id: '1', code: 'a', name: 'b', note: null })).toBe('');
  });
});

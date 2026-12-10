import { expect, test } from 'bun:test';
import { useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { act } from 'react-test-renderer';
import type { VxColumnDef } from '@/shared/datatable';
import { DataTable, useDataTable } from '@/components/datatable';
import { renderHook } from './render-hook';

type Row = { id: string; name: string };
const columns: VxColumnDef<Row>[] = [{ accessorKey: 'name', header: 'Name' }];
const meta = {
  totalRecords: 1,
  totalPages: 1,
  page: 1,
  pageSize: 20,
  hasNextPage: false,
  hasPreviousPage: false,
};

function render(data: Row[], loading: boolean) {
  return renderToStaticMarkup(
    <DataTable mode="server" data={data} columns={columns} meta={meta} loading={loading} />,
  );
}

test('keeps rows visible with an updating badge during a background refresh', () => {
  const html = render([{ id: '1', name: 'Kept row' }], true);
  expect(html).toContain('Kept row');
  expect(html).toContain('Updating…');
  expect(html).toContain('aria-busy="true"');
});

test('shows the skeleton only when there are no rows to keep', () => {
  const empty = render([], true);
  expect(empty).not.toContain('Updating…');
  expect(empty).toContain('animate-pulse');
  const idle = render([{ id: '1', name: 'Idle row' }], false);
  expect(idle).not.toContain('Updating…');
  expect(idle).not.toContain('aria-busy');
});

test('keeps selection on the same parcel when refreshed rows move', async () => {
  const first = { id: 'parcel-1', name: 'First parcel' };
  const second = { id: 'parcel-2', name: 'Second parcel' };
  const harness = await renderHook(() => {
    const [rows, setRows] = useState([first, second]);
    const { table } = useDataTable({
      mode: 'grid',
      data: rows,
      columns,
      getRowId: (row) => row.id,
    });
    return { setRows, table };
  });
  try {
    await act(async () => harness.current.table.getRow(first.id).toggleSelected(true));
    await act(async () => harness.current.setRows([second, first]));
    expect(harness.current.table.getSelectedRowModel().rows.map((row) => row.original.id)).toEqual([
      first.id,
    ]);
  } finally {
    await harness.unmount();
  }
});

import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/datatable';

type Row = { id: string; name: string };
const columns: ColumnDef<Row>[] = [{ accessorKey: 'name', header: 'Name' }];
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

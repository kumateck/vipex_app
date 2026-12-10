import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { DataTable } from '@/components/datatable';
import type { VxColumnDef } from '../lib/engine';
import { ClientDataTable } from './client-data-table';
import { ServerDataTable } from './server-data-table';

type Parcel = { id: string; code: string; amount: number };

const ROWS: Parcel[] = [
  { id: 'p1', code: 'BK-001', amount: 50 },
  { id: 'p2', code: 'BK-002', amount: 20 },
];
const COLUMNS: VxColumnDef<Parcel>[] = [
  { accessorKey: 'code', header: 'Booking' },
  {
    id: 'amount',
    accessorFn: (row) => row.amount,
    header: 'Amount',
    cell: ({ getValue }) => `GHS ${getValue()}`,
  },
];
const noop = () => {};

function server(props: Partial<Parameters<typeof ServerDataTable<Parcel>>[0]> = {}) {
  return renderToStaticMarkup(
    <ServerDataTable<Parcel>
      label="Waiting for pickup"
      columns={COLUMNS}
      getRowId={(row) => row.id}
      rows={ROWS}
      page={1}
      pageSize={10}
      totalRows={2}
      onPageChange={noop}
      onPageSizeChange={noop}
      {...props}
    />,
  );
}

describe('ServerDataTable', () => {
  it('renders rows, an accessible caption and the row range', () => {
    const html = server();
    expect(html).toContain('<caption class="sr-only">Waiting for pickup</caption>');
    expect(html).toContain('BK-002');
    expect(html).toContain('GHS 50');
    expect(html).toContain('1–2 of 2');
  });

  it('shows placeholder rows on the first load and marks the table busy', () => {
    const html = server({ rows: [], loading: true });
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('BK-001');
  });

  it('shows the error with Retry when nothing loaded, and a notice when rows are stale', () => {
    const failed = server({ rows: [], error: 'Network error', onRetry: noop });
    expect(failed).toContain('role="alert"');
    expect(failed).toContain('This list could not be loaded');
    expect(failed).toContain('Retry');
    expect(server({ error: 'Network error', onRetry: noop })).toContain(
      'Showing the last loaded rows.',
    );
  });

  it('shows the empty title', () => {
    expect(server({ rows: [], totalRows: 0, emptyTitle: 'No parcels waiting' })).toContain(
      'No parcels waiting',
    );
  });

  it('keys selection by row id and counts it in the footer', () => {
    const html = server({ selection: { selected: new Set(['p2']), onChange: noop } });
    expect(html).toContain('Select all rows on this page');
    expect(html).toContain('data-state="selected"');
    expect(html).toContain('· 1 selected');
  });

  it('only offers sorting when the endpoint can sort', () => {
    expect(server()).not.toContain('aria-sort');
    expect(server({ sorting: [{ id: 'code', desc: false }], onSortingChange: noop })).toContain(
      'aria-sort="ascending"',
    );
  });

  it('makes rows focusable when they open', () => {
    expect(server({ onRowOpen: noop })).toContain('tabindex="0"');
  });
});

describe('ClientDataTable', () => {
  it('sorts and pages in the browser', () => {
    const html = renderToStaticMarkup(
      <ClientDataTable<Parcel>
        label="Parcels"
        columns={COLUMNS}
        getRowId={(row) => row.id}
        rows={ROWS}
        initialPageSize={1}
        initialSorting={[{ id: 'amount', desc: false }]}
      />,
    );
    expect(html).toContain('GHS 20');
    expect(html).not.toContain('GHS 50');
    expect(html).toContain('1–1 of 2');
  });
});

describe('legacy DataTable on TanStack 9', () => {
  it('still renders client rows and its pagination text', () => {
    const html = renderToStaticMarkup(<DataTable mode="client" data={ROWS} columns={COLUMNS} />);
    expect(html).toContain('BK-001');
    expect(html).toContain('GHS 20');
    expect(html).toContain('Page 1 of 1');
  });

  it('still renders server rows with the backend meta', () => {
    const html = renderToStaticMarkup(
      <DataTable
        mode="server"
        data={ROWS}
        columns={COLUMNS}
        meta={{ page: 2, pageSize: 2, totalRecords: 6, totalPages: 3 } as never}
      />,
    );
    expect(html).toContain('BK-002');
    expect(html).toContain('Page 2 of 3');
  });
});

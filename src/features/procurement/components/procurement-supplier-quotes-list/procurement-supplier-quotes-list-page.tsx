import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  useServerTable,
  type VxColumnDef,
} from '@/shared/datatable';
import {
  ALL,
  FilterBar,
  FilterSelect,
  ListPage,
  StatusBadge,
  statusOptions,
} from '@/shared/layout';
import { useListProcurementSupplierQuotesQuery } from '../../api/procurement.api';
import { useAcceptSupplierQuote } from '../../hooks/use-accept-supplier-quote';
import {
  QUOTE_ACCEPTABLE_STATUS,
  SUPPLIER_QUOTE_STATUS,
  statusOf,
} from '../../utils/procurement-status-labels';

type QuoteRow = NonNullable<
  ReturnType<typeof useListProcurementSupplierQuotesQuery>['data']
>['data'][number];

const getRowId = (row: QuoteRow) => row.id;

function useQuoteColumns(accepting: boolean, onAccept: (id: string) => void) {
  return useMemo<VxColumnDef<QuoteRow>[]>(
    () => [
      { accessorKey: 'quoteNo', header: 'Quote no.' },
      {
        // Source group (demand, supplier): sorts by demand, as the old Demand column did.
        id: 'source',
        accessorFn: (row) => row.demandNo ?? '',
        header: 'Source',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Demand', value: row.original.demandNo ?? '—', strong: true },
              { label: 'Supplier', value: row.original.supplierName ?? '—' },
            ]}
          />
        ),
      },
      {
        id: 'totalCost',
        header: 'Total cost',
        // Same value and formatting as the previous list (totalCostPsw, locale number).
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.totalCostPsw.toLocaleString()}</span>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = statusOf(SUPPLIER_QUOTE_STATUS, row.original.status);
          return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => (
          <Button
            size="sm"
            variant="outline"
            disabled={accepting || row.original.status !== QUOTE_ACCEPTABLE_STATUS}
            onClick={() => onAccept(row.original.id)}
          >
            Accept
          </Button>
        ),
      },
    ],
    [accepting, onAccept],
  );
}

/** Supplier quotes (ERP list template). Server paging and Accept as before, plus a status filter. */
export function ProcurementSupplierQuotesListPage() {
  const [status, setStatus] = useState(ALL);
  const filters = useMemo(
    () => (status === ALL ? undefined : { status: Number(status) }),
    [status],
  );
  const table = useServerTable({ filters });
  const result = useListProcurementSupplierQuotesQuery(table.request);
  const { accept, accepting } = useAcceptSupplierQuote();
  const columns = useQuoteColumns(accepting, (id) => void accept(id));

  return (
    <ListPage
      title="Supplier quotes"
      description="Prices offered by suppliers against demands. Accept a submitted quote to order it."
      actions={
        <Button asChild>
          <Link to="/procurement/supplier-quotes/new">Create quote</Link>
        </Button>
      }
    >
      <ServerDataTable
        label="Supplier quotes"
        tableId="procurement-supplier-quotes"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle={status === ALL ? 'No quotes yet' : 'No quotes with this status'}
        toolbar={
          <FilterBar active={status !== ALL} onReset={() => setStatus(ALL)}>
            <FilterSelect
              label="Status"
              allLabel="All statuses"
              value={status}
              onChange={setStatus}
              options={statusOptions(SUPPLIER_QUOTE_STATUS)}
            />
          </FilterBar>
        }
        {...serverListProps(table, result, 'Quotes could not be loaded.')}
      />
    </ListPage>
  );
}

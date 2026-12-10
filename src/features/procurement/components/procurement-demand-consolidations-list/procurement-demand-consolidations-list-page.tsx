import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  tableDateTime,
  useServerTable,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import { useListProcurementDemandConsolidationsQuery } from '../../api/procurement.api';

type ConsolidationRow = NonNullable<
  ReturnType<typeof useListProcurementDemandConsolidationsQuery>['data']
>['data'][number];

const getRowId = (row: ConsolidationRow) => row.id;
const orDash = (value: string | null | undefined) => value ?? '—';

const COLUMNS: VxColumnDef<ConsolidationRow>[] = [
  { accessorKey: 'consolidationNo', header: 'Consolidation no.' },
  {
    id: 'movement',
    header: 'Movement',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          {
            label: 'Source root',
            value: orDash(row.original.sourceRootLocationId),
            strong: true,
          },
          { label: 'Target main store', value: orDash(row.original.targetMainStoreLocationId) },
        ]}
      />
    ),
  },
  {
    // Recorded group (at, by).
    id: 'createdAt',
    header: 'Recorded',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-36"
        lines={[
          {
            label: 'At',
            value: <span className="tabular-nums">{tableDateTime(row.original.createdAt)}</span>,
            strong: true,
          },
          { label: 'By', value: row.original.createdBy },
        ]}
      />
    ),
  },
];

/**
 * Demand consolidations (ERP list template). Server paging as before. Search (number, note, source or target location, consolidated demand number or item) waits 300 ms after typing.
 */
export function ProcurementDemandConsolidationsListPage() {
  const table = useServerTable();
  const result = useListProcurementDemandConsolidationsQuery(table.request);

  return (
    <ListPage
      title="Demand consolidations"
      description="Demands from branch stores grouped for a single purchase."
      actions={
        <Button asChild>
          <Link to="/procurement/demands/consolidations/new">Create consolidation</Link>
        </Button>
      }
    >
      <ServerDataTable
        label="Demand consolidations"
        tableId="procurement-demand-consolidations"
        columns={COLUMNS}
        getRowId={getRowId}
        columnToggle
        emptyTitle="No consolidations yet"
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search number, location or item',
            }}
            active={table.search.trim() !== ''}
            onReset={() => table.setSearch('')}
          />
        }
        {...serverListProps(table, result, 'Consolidations could not be loaded.')}
      />
    </ListPage>
  );
}

import { useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useListInventoryEventJournalQuery } from '@/features/inventory/api';
import {
  ClientDataTable,
  StackedCell,
  tableDateTime,
  useClientSearch,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import type { InventoryEventJournalRow } from '../../types/inventory-stock.types';
import { INVENTORY_EVENT, labelOf } from '../../utils/inventory-status-labels';

const getRowId = (row: InventoryEventJournalRow) => row.id;

const COLUMNS: VxColumnDef<InventoryEventJournalRow>[] = [
  {
    // Recorded group (at, by): sorts by time, as the old When column did.
    id: 'when',
    accessorFn: (row) => row.createdAt ?? '',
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
  { id: 'event', accessorFn: (row) => labelOf(INVENTORY_EVENT, row.eventType), header: 'Event' },
  {
    id: 'entity',
    accessorFn: (row) => `${row.entityType} / ${row.entityId}`,
    header: 'Entity',
    cell: ({ row }) => (
      <span>
        {row.original.entityType}{' '}
        <span className="text-muted-foreground font-mono text-xs">{row.original.entityId}</span>
      </span>
    ),
  },
];

/** Inventory event journal (ERP list template). Data and the New correction link are unchanged. */
export function InventoryAuditJournalPage() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const query = useListInventoryEventJournalQuery(
    { companyId: companyId ?? '' },
    { skip: !companyId },
  );
  const toText = useCallback(
    (row: InventoryEventJournalRow) =>
      [labelOf(INVENTORY_EVENT, row.eventType), row.entityType, row.entityId, row.createdBy].join(
        ' ',
      ),
    [],
  );
  const all = useMemo(() => query.data ?? [], [query.data]);
  const search = useClientSearch(all, toText);

  return (
    <ListPage
      title="Inventory audit journal"
      description="Every policy, approval, valuation, replenishment, task and correction event."
      actions={
        <Button asChild>
          <Link to="/inventory/audit/corrections/new">New correction</Link>
        </Button>
      }
    >
      <ClientDataTable
        label="Inventory audit journal"
        tableId="inventory-audit-journal"
        columns={COLUMNS}
        getRowId={getRowId}
        rows={search.rows}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'The journal could not be loaded.' : null}
        onRetry={query.refetch}
        columnToggle
        emptyTitle={search.searching ? 'No events match this search' : 'No events in the journal'}
        toolbar={
          <FilterBar
            search={{
              value: search.search,
              onChange: search.setSearch,
              placeholder: 'Search events',
            }}
            active={search.searching}
            onReset={() => search.setSearch('')}
          />
        }
      />
    </ListPage>
  );
}

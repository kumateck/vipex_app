import { useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useListReplenishmentProposalsQuery } from '@/features/inventory/api';
import {
  ClientDataTable,
  tableDateTime,
  useClientSearch,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar, ListPage, StatusBadge } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import type { ReplenishmentProposal } from '../../types/inventory-stock.types';
import { REPLENISHMENT_STATUS, statusOf } from '../../utils/inventory-status-labels';

const getRowId = (row: ReplenishmentProposal) => row.id;
const viewUrl = (id: string) => `/inventory/replenishment-proposals/view/${id}`;

const COLUMNS: VxColumnDef<ReplenishmentProposal>[] = [
  { accessorKey: 'proposalNo', header: 'Proposal no.' },
  {
    id: 'status',
    accessorFn: (row) => statusOf(REPLENISHMENT_STATUS, row.status).label,
    header: 'Status',
    cell: ({ row }) => {
      const status = statusOf(REPLENISHMENT_STATUS, row.original.status);
      return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
    },
  },
  {
    id: 'generatedAt',
    accessorFn: (row) => row.generatedAt ?? '',
    header: 'Generated',
    cell: ({ row }) => (
      <span className="tabular-nums">{tableDateTime(row.original.generatedAt)}</span>
    ),
  },
  {
    id: 'actions',
    header: 'Actions',
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) => (
      <Button asChild size="sm" variant="outline">
        <Link to={viewUrl(row.original.id)}>View</Link>
      </Button>
    ),
  },
];

/** Replenishment proposals (ERP list template). Data and links are unchanged. */
export function InventoryReplenishmentProposalsPage() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const navigate = useNavigate();
  const query = useListReplenishmentProposalsQuery(
    { companyId: companyId ?? '' },
    { skip: !companyId },
  );
  const toText = useCallback(
    (row: ReplenishmentProposal) =>
      `${row.proposalNo} ${statusOf(REPLENISHMENT_STATUS, row.status).label}`,
    [],
  );
  const all = useMemo(() => query.data ?? [], [query.data]);
  const search = useClientSearch(all, toText);

  return (
    <ListPage
      title="Replenishment proposals"
      description="Generated reorder proposals and their approval status."
      actions={
        <Button asChild>
          <Link to="/inventory/replenishment-proposals/new">Generate proposal</Link>
        </Button>
      }
    >
      <ClientDataTable
        label="Replenishment proposals"
        tableId="inventory-replenishment-proposals"
        columns={COLUMNS}
        getRowId={getRowId}
        rows={search.rows}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Proposals could not be loaded.' : null}
        onRetry={query.refetch}
        onRowOpen={(row) => navigate(viewUrl(row.id))}
        emptyTitle={
          search.searching ? 'No proposals match this search' : 'No proposals generated yet'
        }
        toolbar={
          <FilterBar
            search={{
              value: search.search,
              onChange: search.setSearch,
              placeholder: 'Search proposals',
            }}
            active={search.searching}
            onReset={() => search.setSearch('')}
          />
        }
      />
    </ListPage>
  );
}

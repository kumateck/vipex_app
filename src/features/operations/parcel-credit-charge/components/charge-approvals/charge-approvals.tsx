import { ServerDataTable } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import { useChargeApprovals } from '../../hooks';
import { ChargeApprovalDialog } from '../../dialogs';
import type { ChargeCorrection } from '../../types';
import { useChargeApprovalColumns } from './use-charge-approval-columns';
import { DEFAULT_PAGE_SIZE } from '@/shared/datatable';

/** The server returns 20 rows a page and only says whether a next page exists. */
const PAGE_SIZE = DEFAULT_PAGE_SIZE;
const PAGE_SIZES = [PAGE_SIZE];
const NONE: ChargeCorrection[] = [];
const getRowId = (row: ChargeCorrection) => row.id;

export function ChargeApprovalsPage() {
  const model = useChargeApprovals();
  const columns = useChargeApprovalColumns(model);
  const { query, page } = model;
  const rows = query.currentData?.data ?? NONE;
  // No total from the API: count one extra row while a next page exists so Next stays enabled.
  const totalRows = (page - 1) * PAGE_SIZE + rows.length + (query.currentData?.hasNextPage ? 1 : 0);

  return (
    <ListPage
      title="Parcel Charge Approvals"
      description="Review corrections from zero charge to CREDIT. Approval updates the parcel and sender’s credit balance."
    >
      <ServerDataTable
        label="Charge correction requests"
        tableId="parcel-charge-approvals"
        columns={columns}
        getRowId={getRowId}
        rows={rows}
        page={page}
        pageSize={PAGE_SIZE}
        pageSizes={PAGE_SIZES}
        totalRows={totalRows}
        onPageChange={(next) => model.setPage(next)}
        onPageSizeChange={() => undefined}
        loading={query.isFetching && !query.currentData}
        refreshing={query.isFetching && Boolean(query.currentData)}
        error={query.isError ? 'Charge requests could not load.' : null}
        onRetry={() => void query.refetch()}
        emptyTitle="No charge correction requests found."
        toolbar={
          <FilterBar
            search={{
              value: model.searchInput,
              onChange: (value) => model.setSearchInput(value.slice(0, 80)),
              placeholder: 'Search booking or tracking code',
              label: 'Search charge requests',
            }}
          />
        }
      />
      <ChargeApprovalDialog model={model} />
    </ListPage>
  );
}

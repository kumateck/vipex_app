import { memo, type ReactNode } from 'react';
import { ServerDataTable } from '@/shared/datatable';
import type { OtpApprovalQueueItem } from '@/shared/shipments/receiver-otp-exception';
import { useOtpApprovalColumns, type useOtpApprovalQueue } from '../../hooks';
import { DEFAULT_PAGE_SIZE } from '@/shared/datatable';

/** The API returns 20 rows a page and only says whether a next page exists. */
const PAGE_SIZE = DEFAULT_PAGE_SIZE;
const PAGE_SIZES = [PAGE_SIZE];
const NONE: OtpApprovalQueueItem[] = [];
const getRowId = (row: OtpApprovalQueueItem) => row.id;

type Props = {
  queue: ReturnType<typeof useOtpApprovalQueue>;
  onSelect: (parcel: OtpApprovalQueueItem, trigger: HTMLButtonElement) => void;
  toolbar: ReactNode;
};

export const OtpApprovalTable = memo(function OtpApprovalTable({
  queue,
  onSelect,
  toolbar,
}: Props) {
  const { currentData, isFetching, isError, refetch } = queue.query;
  const columns = useOtpApprovalColumns(onSelect);
  const rows = currentData?.items ?? NONE;
  // No total from the API: count one extra row while a next page exists so Next stays enabled.
  const totalRows = (queue.page - 1) * PAGE_SIZE + rows.length + (currentData?.hasNextPage ? 1 : 0);

  return (
    <ServerDataTable
      label="Parcels awaiting OTP confirmation"
      tableId="parcel-otp-approvals"
      columns={columns}
      getRowId={getRowId}
      rows={rows}
      page={queue.page}
      pageSize={PAGE_SIZE}
      pageSizes={PAGE_SIZES}
      totalRows={totalRows}
      onPageChange={queue.setPage}
      onPageSizeChange={() => undefined}
      loading={!currentData && !isError}
      refreshing={isFetching && Boolean(currentData)}
      error={isError ? 'Unable to load OTP approvals.' : null}
      onRetry={() => void refetch()}
      emptyTitle="No parcels awaiting OTP confirmation for this workflow and search."
      toolbar={toolbar}
    />
  );
});

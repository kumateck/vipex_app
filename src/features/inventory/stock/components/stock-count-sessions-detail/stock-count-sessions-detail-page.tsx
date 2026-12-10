import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { formatDateTime as formatDateTimeShared } from '@/lib/dates';
import { ClientDataTable } from '@/shared/datatable';
import { DetailPage, StatusBadge } from '@/shared/layout';
import type { StockCountSessionLine } from '@/features/inventory/stock/types/inventory-stock.types';
import { useInventoryNameLookups } from '../../hooks/use-inventory-name-lookups';
import { useStockCountSessionDetail } from '../../hooks/use-stock-count-session-detail';
import { STOCK_COUNT_SESSION_STATUS, statusOrUnknown } from '../../utils/inventory-status-labels';
import { countSessionLineColumns } from './count-session-line-columns';

const lineId = (row: StockCountSessionLine) => row.id;

export function StockCountSessionsDetailPage() {
  const state = useStockCountSessionDetail();
  const names = useInventoryNameLookups();
  const { data, query } = state;
  const status = data ? statusOrUnknown(STOCK_COUNT_SESSION_STATUS, data.status) : null;
  const columns = useMemo(
    () => countSessionLineColumns(state, names.productName),
    [state, names.productName],
  );

  return (
    <DetailPage
      title={data ? `Count session ${data.sessionNo}` : 'Stock Count Session'}
      description={data ? names.locationName(data.locationId) : undefined}
      back={{ to: '/inventory/stock-count-sessions', label: 'Back to sessions' }}
      status={status ? <StatusBadge tone={status.tone}>{status.label}</StatusBadge> : undefined}
      loading={query.isLoading}
      error={query.error}
      onRetry={() => void query.refetch()}
      actions={
        data ? (
          <>
            <Button
              variant="outline"
              onClick={state.onSubmitSession}
              disabled={state.submitting || data.status !== 0}
            >
              Submit Session
            </Button>
            <Button
              onClick={state.onApproveSession}
              disabled={state.approving || data.status !== 1}
            >
              Approve and Reconcile
            </Button>
          </>
        ) : undefined
      }
      summary={
        data
          ? [
              { label: 'Lines', value: String(data.lines?.length ?? 0) },
              {
                label: 'Created',
                value: data.createdAt ? formatDateTimeShared(data.createdAt) : 'N/A',
              },
            ]
          : undefined
      }
    >
      {!query.isLoading && !data && !query.error ? (
        <p className="text-muted-foreground text-sm">Session not found.</p>
      ) : null}
      {data ? (
        <ClientDataTable
          label="Count lines"
          tableId="stock-count-session-lines"
          columns={columns}
          getRowId={lineId}
          rows={data.lines ?? []}
          emptyTitle="No lines in this session."
        />
      ) : null}
    </DetailPage>
  );
}

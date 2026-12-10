import { Button } from '@/components/ui/button';
import { ClientDataTable } from '@/shared/datatable';
import { PageError } from '@/shared/layout';
import { parcelStatusLabel } from '@/shared/shipments/parcel-status-labels';
import { useParcelAnalyticsDetailColumns, useParcelAnalyticsDetails } from '../../hooks';
import type { ParcelAnalyticsDetail, ParcelAnalyticsQuery } from '../../types';

const getRowId = (row: ParcelAnalyticsDetail) => row.id;

export function ParcelAnalyticsDetails({
  query,
  onClose,
}: {
  query: ParcelAnalyticsQuery;
  onClose: () => void;
}) {
  const result = useParcelAnalyticsDetails(query);
  const columns = useParcelAnalyticsDetailColumns();
  return (
    <section
      className="border-surface-border bg-card space-y-3 rounded-lg border p-card"
      aria-label="Matching parcels"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Matching parcels</h2>
          <p className="text-sm text-muted-foreground">
            {query.status === undefined ? 'All statuses' : parcelStatusLabel(query.status)} ·{' '}
            {query.from} to {query.to}
          </p>
        </div>
        <Button variant="outline" onClick={onClose}>
          Close parcel list
        </Button>
      </div>
      {result.isError ? (
        <PageError
          title="Could not load matching parcels"
          error={result.error}
          onRetry={() => void result.refetch()}
        />
      ) : result.isFetching ? (
        <p role="status">Loading matching parcels…</p>
      ) : (
        <ClientDataTable
          label={`Matching parcels, page ${result.page}`}
          tableId="parcel-analytics-details"
          columns={columns}
          getRowId={getRowId}
          rows={result.data?.rows}
          initialPageSize={50}
          emptyTitle="No matching parcels."
        />
      )}
      <div className="flex items-center justify-end gap-3">
        <Button
          variant="outline"
          disabled={result.page === 1 || result.isFetching}
          onClick={() => result.setPage((page) => page - 1)}
        >
          Previous page
        </Button>
        <span className="text-sm">Page {result.page}</span>
        <Button
          variant="outline"
          disabled={!result.data?.hasMore || result.isFetching || result.isError}
          onClick={() => result.setPage((page) => page + 1)}
        >
          Next page
        </Button>
      </div>
    </section>
  );
}

import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/datatable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import ScrollableWrapper from '@/components/ui/scroll-wrapper';
import type { ParcelStatusTableProps } from '../../types';
import { useParcelStatusColumns } from '../../hooks/use-parcel-status-columns';
import { PaymentTypeFilter } from './payment-type-filter';
import { ParcelStatusSearch } from './parcel-status-search';
import { ParcelSavedOutcomesFilter } from './parcel-saved-outcomes-filter';
import { CallQueuePrint } from './call-queue-print';
import { CallQueueStatusFilter } from './call-queue-status-filter';

export function ParcelStatusTable(props: ParcelStatusTableProps) {
  const {
    rows,
    loading,
    isSaving,
    companyId,
    branchId,
    searchInput,
    onSearchInputChange,
    onSearchSubmit,
    meta,
    onRequestChange,
    paymentType,
    onPaymentTypeChange,
    includeSavedOutcomes,
    onIncludeSavedOutcomesChange,
  } = props;
  const selectedCount = props.selectedRows.length;
  const columns = useParcelStatusColumns({ ...props, selectedCount });
  return (
    <ScrollableWrapper>
      <Card>
        <CardHeader>
          <CardTitle>Parcel Status (Call Receivers)</CardTitle>
          <CardDescription>
            The queue shows assigned calls and follow-ups. Include saved outcomes to review closed
            calls.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ParcelStatusSearch
            value={searchInput}
            onChange={onSearchInputChange}
            onSubmit={onSearchSubmit}
            disabled={!companyId || !branchId}
          />
          <div className="flex flex-wrap items-center gap-4">
            <CallQueueStatusFilter
              value={props.parcelStatus}
              onChange={props.onParcelStatusChange}
            />
            <PaymentTypeFilter value={paymentType} onChange={onPaymentTypeChange} />
            <ParcelSavedOutcomesFilter
              value={includeSavedOutcomes}
              onChange={onIncludeSavedOutcomesChange}
              disabled={isSaving}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              onClick={props.onOpenBulk}
              disabled={isSaving || loading || selectedCount === 0}
            >
              Bulk call outcome ({selectedCount})
            </Button>
            <CallQueuePrint
              rows={selectedCount ? props.selectedRows : rows}
              selected={selectedCount > 0}
              page={meta.page}
              disabled={loading || isSaving}
            />
          </div>
          <DataTable
            mode="server"
            data={rows}
            columns={columns}
            meta={meta}
            loading={loading}
            showSearch={false}
            enableVirtualization={false}
            pageSizeOptions={[10, 20, 30, 40, 50]}
            onRequestChange={onRequestChange}
          />
        </CardContent>
      </Card>
    </ScrollableWrapper>
  );
}

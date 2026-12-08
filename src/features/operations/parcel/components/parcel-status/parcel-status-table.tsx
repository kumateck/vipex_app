import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/datatable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import ScrollableWrapper from '@/components/ui/scroll-wrapper';
import type { ParcelStatusTableProps } from '../../types';
import { useParcelStatusColumns } from '../../hooks/use-parcel-status-columns';
import { PaymentTypeFilter } from './payment-type-filter';
import { ParcelStatusSearch } from './parcel-status-search';
import { ParcelSavedOutcomesFilter } from './parcel-saved-outcomes-filter';
import { EMPTY_META as DEFAULT_META } from '../parcel-super-search/constants';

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
  const selectedCount = rows.filter(
    (row) => props.selectedIds.has(row.id) && !row.callCenterCalledAt,
  ).length;
  const columns = useParcelStatusColumns(props);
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
            <PaymentTypeFilter value={paymentType} onChange={onPaymentTypeChange} />
            <ParcelSavedOutcomesFilter
              value={includeSavedOutcomes}
              onChange={onIncludeSavedOutcomesChange}
              disabled={isSaving}
            />
          </div>
          {selectedCount > 0 ? (
            <Button type="button" onClick={props.onOpenBulk} disabled={isSaving || loading}>
              Bulk call outcome ({selectedCount})
            </Button>
          ) : null}
          <DataTable
            mode="server"
            data={rows}
            columns={columns}
            meta={meta ?? DEFAULT_META}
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

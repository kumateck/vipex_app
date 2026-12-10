import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { InventoryMaintenanceStatus } from '@/db/schemas/enums';
import { useGetStockMaintenanceRecordQuery } from '@/features/inventory/api';
import { useListInventoryLocationOptionsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import { useListInventoryProductOptionsQuery } from '@/features/inventory/products/api/inventory-products.api';
import { DetailPage, StatusBadge } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import { InventoryFieldList } from '../../../shared';
import { StockMaintenanceResolveForm } from '../../components/stock-maintenance-resolve-form';
import { useResolveStockMaintenanceAction } from '../../hooks/use-stock-actions';
import {
  stockMaintenanceIssueTypeLabelByValue,
  stockMaintenanceStatusLabelByValue,
} from '../../constants/stock-options';

export function StockMaintenanceDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const { data, isLoading, error, refetch } = useGetStockMaintenanceRecordQuery(id, { skip: !id });
  const { onSubmit, isSubmitting } = useResolveStockMaintenanceAction(id);
  const { data: locations = [] } = useListInventoryLocationOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { data: productsData = [] } = useListInventoryProductOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const locationNameById = useMemo(
    () => new Map(locations.map((row) => [row.id, row.name] as const)),
    [locations],
  );
  const productNameById = useMemo(
    () => new Map(productsData.map((row) => [row.id, row.name] as const)),
    [productsData],
  );

  const openQty = data
    ? Math.max(
        0,
        Number(data.quantity) - Number(data.quantityReturned) - Number(data.quantityDisposed),
      )
    : 0;
  const isOpen = data?.status === InventoryMaintenanceStatus.OPEN;

  return (
    <DetailPage
      title="Maintenance Record Details"
      back={{ to: '/inventory/stock-maintenance', label: 'Back to list' }}
      status={
        data ? (
          <StatusBadge tone={isOpen ? 'warning' : 'neutral'}>
            {stockMaintenanceStatusLabelByValue.get(data.status) ?? data.status}
          </StatusBadge>
        ) : undefined
      }
      loading={isLoading}
      error={error ?? (!isLoading && !data ? 'Failed to load maintenance record' : undefined)}
      onRetry={() => void refetch()}
      summary={
        data
          ? [
              { label: 'Recorded qty', value: data.quantity },
              { label: 'Returned qty', value: data.quantityReturned },
              { label: 'Disposed qty', value: data.quantityDisposed },
              {
                label: 'Open qty',
                value: String(openQty),
                tone: openQty > 0 ? 'warning' : 'neutral',
              },
            ]
          : undefined
      }
    >
      {data ? (
        <InventoryFieldList
          items={[
            { label: 'Product', value: productNameById.get(data.productId) ?? data.productId },
            { label: 'Location', value: locationNameById.get(data.locationId) ?? data.locationId },
            {
              label: 'Issue type',
              value: stockMaintenanceIssueTypeLabelByValue.get(data.issueType) ?? data.issueType,
            },
            { label: 'Notes', value: data.notes ?? '-' },
          ]}
        />
      ) : null}
      {isOpen ? (
        <StockMaintenanceResolveForm onSubmit={onSubmit} isSubmitting={isSubmitting} />
      ) : null}
    </DetailPage>
  );
}

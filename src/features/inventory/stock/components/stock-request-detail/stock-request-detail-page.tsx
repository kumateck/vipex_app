import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useGetStockRequestQuery } from '@/features/inventory/api';
import { useListInventoryLocationOptionsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import { useListInventoryProductOptionsQuery } from '@/features/inventory/products/api/inventory-products.api';
import { DetailPage, StatusBadge } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import { stockRequestStatusLabelByValue } from '../../constants/stock-options';
import { StockRequestFieldList } from './stock-request-field-list';
import { StockRequestLinesTable } from './stock-request-lines-table';

const NOOP = () => {};

export function StockRequestDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const { data: request, isLoading, error, refetch } = useGetStockRequestQuery(id, { skip: !id });

  const { data: locations = [] } = useListInventoryLocationOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { data: products = [] } = useListInventoryProductOptionsQuery(
    { companyId },
    { skip: !companyId },
  );

  const locationNameById = useMemo(
    () => new Map(locations.map((location) => [location.id, location.name] as const)),
    [locations],
  );
  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product] as const)),
    [products],
  );

  const status = request
    ? (stockRequestStatusLabelByValue.get(request.status) ?? String(request.status))
    : null;

  return (
    <DetailPage
      title="Stock request details"
      back={{ to: '/inventory/stock-requests', label: 'Back to list' }}
      status={status ? <StatusBadge tone="neutral">{status}</StatusBadge> : undefined}
      loading={isLoading}
      error={error ?? (!isLoading && !request ? 'Stock request could not be loaded.' : undefined)}
      onRetry={() => void refetch()}
    >
      {request ? (
        <>
          <StockRequestFieldList
            request={request}
            locationNameById={locationNameById}
            showDecision
          />
          <StockRequestLinesTable
            request={request}
            productById={productById}
            canFulfill={false}
            canAcknowledge={false}
            showActions={false}
            isAutoFulfilling={false}
            onAutoFulfillLine={NOOP}
          />
        </>
      ) : null}
    </DetailPage>
  );
}

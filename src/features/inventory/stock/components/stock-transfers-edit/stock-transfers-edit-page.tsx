import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth-store';
import { useListInventoryLocationsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import { useListInventoryProductsQuery } from '@/features/inventory/products/api/inventory-products.api';
import { useGetStockTransferQuery } from '@/features/inventory/api';
import { InventoryFormPage } from '../../../shared';
import { StockTransferStatusForm } from '../../components/stock-transfer-status-form';
import { useUpdateStockTransferAction } from '../../hooks/use-stock-actions';

const OPTIONS_PAGE_SIZE = 100;
const TITLE = 'Dispatch / fulfill stock transfer';

export function StockTransfersEditPage() {
  const { id } = useParams<{ id: string }>();
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);

  const {
    data: transfer,
    isLoading,
    error,
    refetch,
  } = useGetStockTransferQuery(id ?? '', {
    skip: !id,
  });
  const { onSubmit, isSubmitting } = useUpdateStockTransferAction(id ?? '');

  const optionsQuery = useMemo(
    () => ({ page: 1, pageSize: OPTIONS_PAGE_SIZE, filters: { companyId } }),
    [companyId],
  );
  const { data: productsData } = useListInventoryProductsQuery(optionsQuery, { skip: !companyId });
  const { data: locationsData } = useListInventoryLocationsQuery(optionsQuery, {
    skip: !companyId,
  });

  const lookups = useMemo(() => {
    const products = productsData?.data ?? [];
    return {
      productNameById: new Map(products.map((product) => [product.id, product.name] as const)),
      productConversionsById: new Map(
        products.map((product) => [product.id, product.unitConversions ?? []] as const),
      ),
      locationNameById: new Map(
        (locationsData?.data ?? []).map((location) => [location.id, location.name] as const),
      ),
    };
  }, [productsData, locationsData]);

  if (!id || !transfer) {
    return (
      <InventoryFormPage
        title={TITLE}
        back={{ to: '/inventory/stock-transfers', label: 'Back to transfer shipments' }}
        submitLabel="Save changes"
        isSubmitting={false}
        loading={Boolean(id) && (isLoading || !error)}
        error={!id ? 'Invalid stock transfer id' : error}
        onRetry={id ? () => void refetch() : undefined}
      >
        {null}
      </InventoryFormPage>
    );
  }

  return (
    <StockTransferStatusForm
      transfer={transfer}
      onSubmit={onSubmit}
      isSubmitting={isSubmitting}
      title={TITLE}
      submitButtonText="Save changes"
      actions={
        <Button asChild variant="outline">
          <Link to={`/inventory/stock-transfers/receive/${transfer.id}`}>
            Receive / Acknowledge
          </Link>
        </Button>
      }
      {...lookups}
    />
  );
}

import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useGetStockTransferQuery } from '@/features/inventory/api';
import { useListInventoryLocationOptionsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import { useListInventoryProductOptionsQuery } from '@/features/inventory/products/api/inventory-products.api';
import { formatBaseQuantityWithBestUnits } from '@/shared/inventory/quantity-display';
import { FormSection } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import { InventoryFieldList, InventoryFormPage } from '../../../shared';
import { useAcknowledgeStockTransferReceiptAction } from '../../hooks/use-stock-actions';
import { StockTransferReceiveForm } from './stock-transfer-receive-form';

export function StockTransferReceivePage() {
  const { id = '' } = useParams<{ id: string }>();
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);

  const { data: transfer, isLoading, error, refetch } = useGetStockTransferQuery(id, { skip: !id });
  const { data: productsData = [] } = useListInventoryProductOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { data: locations = [] } = useListInventoryLocationOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { onSubmit, isSubmitting } = useAcknowledgeStockTransferReceiptAction(id);

  const product = productsData.find((row) => row.id === transfer?.productId);
  const conversionRows = useMemo(
    () =>
      (product?.unitConversions ?? []).map((item) => ({
        unitOfMeasure: item.unitOfMeasure,
        factorToBase: Number.parseInt(item.factorToBase, 10),
      })),
    [product?.unitConversions],
  );
  const baseUnitOfMeasure = product?.unitOfMeasure ?? 0;
  const pendingAckBase = Number(
    transfer?.acceptance?.pendingToAcknowledge ?? transfer?.fulfilledQuantity ?? 0,
  );
  const remainingToFulfillBase = Math.max(
    0,
    Number(transfer?.quantity ?? 0) - Number(transfer?.fulfilledQuantity ?? 0),
  );
  const locationNameById = useMemo(
    () => new Map(locations.map((location) => [location.id, location.name] as const)),
    [locations],
  );

  if (!transfer) {
    return (
      <InventoryFormPage
        title="Receive stock transfer"
        back={{ to: '/inventory/stock-transfers', label: 'Back to transfer shipments' }}
        submitLabel="Acknowledge Receipt"
        isSubmitting={false}
        loading={isLoading || (!error && Boolean(id))}
        error={error ?? (id ? undefined : 'Failed to load stock transfer receiving details')}
        onRetry={() => void refetch()}
      >
        {null}
      </InventoryFormPage>
    );
  }

  const quantity = (value: string) => formatBaseQuantityWithBestUnits(value, conversionRows);

  return (
    <StockTransferReceiveForm
      transfer={transfer}
      conversionRows={conversionRows}
      baseUnitOfMeasure={baseUnitOfMeasure}
      pendingAckBase={pendingAckBase}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      before={
        <>
          <FormSection title="Transfer" columns={1}>
            <InventoryFieldList
              items={[
                { label: 'Product', value: product?.name ?? transfer.productId },
                {
                  label: 'From',
                  value: locationNameById.get(transfer.fromLocationId) ?? transfer.fromLocationId,
                },
                {
                  label: 'To',
                  value: locationNameById.get(transfer.toLocationId) ?? transfer.toLocationId,
                },
                { label: 'Requested', value: quantity(transfer.quantity) },
                { label: 'Fulfilled', value: quantity(transfer.fulfilledQuantity) },
                {
                  label: 'Pending receipt acknowledgement',
                  value: quantity(String(pendingAckBase)),
                },
              ]}
            />
          </FormSection>
          {pendingAckBase <= 0 && remainingToFulfillBase > 0 ? (
            <div
              role="status"
              className="border-status-warning/40 bg-status-warning-surface flex flex-wrap items-center justify-between gap-3 rounded-lg border p-card text-sm"
            >
              <p className="text-muted-foreground">
                Nothing is ready to acknowledge yet. First dispatch/fulfill quantity from source
                location, then return here to acknowledge receipt.
              </p>
              <Button asChild variant="outline" size="sm">
                <Link to={`/inventory/stock-transfers/edit/${transfer.id}`}>
                  Open dispatch / fulfill
                </Link>
              </Button>
            </div>
          ) : null}
        </>
      }
    />
  );
}

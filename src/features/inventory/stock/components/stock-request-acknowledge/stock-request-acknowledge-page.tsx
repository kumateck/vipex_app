import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useGetStockRequestQuery } from '@/features/inventory/api';
import { useListInventoryProductOptionsQuery } from '@/features/inventory/products/api/inventory-products.api';
import { formatBaseQuantityWithBestUnits } from '@/shared/inventory/quantity-display';
import { FormSection } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import { InventoryFieldList, InventoryFormPage } from '../../../shared';
import { useAcknowledgeStockRequestLineAction } from '../../hooks/use-stock-actions';
import { StockRequestAcknowledgeForm } from './stock-request-acknowledge-form';

export function StockRequestAcknowledgePage() {
  const { requestId = '', lineId = '' } = useParams<{ requestId: string; lineId: string }>();
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const {
    data: request,
    isLoading,
    error,
    refetch,
  } = useGetStockRequestQuery(requestId, { skip: !requestId });
  const { data: productsData = [] } = useListInventoryProductOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { onSubmit, isSubmitting } = useAcknowledgeStockRequestLineAction(requestId);

  const line = request?.lines?.find((row) => row.id === lineId);
  const product = productsData.find((row) => row.id === line?.productId);
  const pendingAckBase = Math.max(0, Number(line?.pendingAcknowledgementQuantity ?? 0));
  const conversionRows = useMemo(
    () =>
      (product?.unitConversions ?? []).map((item) => ({
        unitOfMeasure: item.unitOfMeasure,
        factorToBase: Number.parseInt(item.factorToBase, 10),
      })),
    [product?.unitConversions],
  );
  const baseUnitOfMeasure = product?.unitOfMeasure ?? 0;

  const back = { to: `/inventory/stock-requests/receive/${requestId}`, label: 'Back to request' };

  if (!request || !line) {
    return (
      <InventoryFormPage
        title="Acknowledge request line receipt"
        back={back}
        submitLabel="Acknowledge Receipt"
        isSubmitting={false}
        loading={isLoading}
        error={
          isLoading ? undefined : (error ?? 'Failed to load stock request acknowledgement details')
        }
        onRetry={() => void refetch()}
      >
        {null}
      </InventoryFormPage>
    );
  }

  return (
    <StockRequestAcknowledgeForm
      requestId={requestId}
      lineId={lineId}
      pendingAckBase={pendingAckBase}
      conversionRows={conversionRows}
      baseUnitOfMeasure={baseUnitOfMeasure}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      before={
        <FormSection title="Request line" columns={1}>
          <InventoryFieldList
            items={[
              { label: 'Product', value: product?.name ?? line.productId },
              {
                label: 'Fulfilled',
                value: formatBaseQuantityWithBestUnits(line.fulfilledQuantity, conversionRows),
              },
              {
                label: 'Already acknowledged',
                value: formatBaseQuantityWithBestUnits(
                  line.acknowledgedQuantity ?? '0',
                  conversionRows,
                ),
              },
              {
                label: 'Pending acknowledgement',
                value: formatBaseQuantityWithBestUnits(String(pendingAckBase), conversionRows),
              },
            ]}
          />
        </FormSection>
      }
    />
  );
}

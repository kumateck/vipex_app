import { useMemo } from 'react';
import { FormProvider } from 'react-hook-form';
import { useParams } from 'react-router-dom';
import { Field, FieldLabel } from '@/components/ui/field';
import { FormErrorBanner, FormFields } from '@/shared/forms';
import { formatBaseQuantityWithBestUnits } from '@/shared/inventory/quantity-display';
import { FormSection } from '@/shared/layout';
import { InventoryFieldList, InventoryFormPage } from '../../../shared';
import { useStockRequestFulfillForm } from '../../hooks/use-stock-request-fulfill-form';
import { stockRequestFulfillFields } from '../../utils/stock-request-fulfill-form';
import { FulfillQuantityInput } from './fulfill-quantity-input';
import { StockRequestAllocationCandidatesTable } from './stock-request-allocation-candidates-table';

export function StockRequestFulfillPage() {
  const { requestId = '', lineId = '' } = useParams<{ requestId: string; lineId: string }>();
  const fulfill = useStockRequestFulfillForm(requestId, lineId);
  const { request, line, product, conversions, exceedsAvailable, unitOptions } = fulfill;
  const isSubmitting = fulfill.form.formState.isSubmitting;

  const fields = useMemo(
    () =>
      stockRequestFulfillFields(
        {
          type: 'custom',
          name: 'fulfillQuantity',
          label: 'Fulfill quantity',
          render: (props) => (
            <FulfillQuantityInput {...props} exceedsAvailable={exceedsAvailable} />
          ),
        },
        unitOptions,
      ),
    [exceedsAvailable, unitOptions],
  );

  const back = { to: `/inventory/stock-requests/issue/${requestId}`, label: 'Back to request' };

  if (!request || !line) {
    const { isLoading, error, refetch } = fulfill.requestQuery;
    return (
      <InventoryFormPage
        title="Fulfill stock request line"
        back={back}
        submitLabel="Fulfill"
        isSubmitting={false}
        loading={isLoading}
        error={isLoading ? undefined : (error ?? 'Failed to load stock request line')}
        onRetry={() => void refetch()}
      >
        {null}
      </InventoryFormPage>
    );
  }

  const { locationNameById, sourceLocationId, availableAtSource, maxFulfillableNow } = fulfill;
  const sourceLocationName = sourceLocationId
    ? (locationNameById.get(sourceLocationId) ?? sourceLocationId)
    : '-';
  const quantity = (value: string) => formatBaseQuantityWithBestUnits(value, conversions);

  return (
    <FormProvider {...fulfill.form}>
      <InventoryFormPage
        title="Fulfill stock request line"
        back={back}
        onSubmit={fulfill.onSubmit}
        submitLabel="Fulfill"
        submittingLabel="Saving..."
        isSubmitting={isSubmitting}
        submitDisabled={!sourceLocationId || maxFulfillableNow <= 0 || exceedsAvailable}
        width="form"
      >
        <FormSection title="Request line" columns={1}>
          <InventoryFieldList
            items={[
              { label: 'Product', value: product?.name ?? line.productId },
              {
                label: 'Requester location',
                value:
                  locationNameById.get(request.requesterLocationId) ?? request.requesterLocationId,
              },
              { label: 'Requested', value: quantity(line.requestedQuantity) },
              { label: 'Fulfilled', value: quantity(line.fulfilledQuantity) },
              { label: 'Remaining', value: quantity(String(fulfill.remaining)) },
            ]}
          />
        </FormSection>
        <FormErrorBanner message={fulfill.serverError} onDismiss={fulfill.clearServerError} />
        <FormSection title="Fulfillment details" columns={1}>
          <StockRequestAllocationCandidatesTable
            candidates={fulfill.allocation?.candidates ?? []}
            locationNameById={locationNameById}
          />
          <Field>
            <FieldLabel>Issuing location</FieldLabel>
            <p className="text-sm">{sourceLocationName}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Available at source: {availableAtSource} base | Max fulfillable now:{' '}
              {maxFulfillableNow} base
            </p>
          </Field>
          <FormFields fields={fields} columns={2} disabled={isSubmitting} />
        </FormSection>
      </InventoryFormPage>
    </FormProvider>
  );
}

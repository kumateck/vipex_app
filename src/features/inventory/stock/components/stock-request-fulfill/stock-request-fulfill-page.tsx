import { useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useParams } from 'react-router-dom';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { Textarea } from '@/components/ui/textarea';
import {
  useGetStockRequestLineAllocationQuery,
  useGetStockRequestQuery,
} from '@/features/inventory/api';
import { useListInventoryLocationOptionsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import { useListInventoryProductOptionsQuery } from '@/features/inventory/products/api/inventory-products.api';
import { UNIT_OF_MEASURE_OPTIONS } from '@/features/inventory/products/components/inventory-product-columns';
import { formatBaseQuantityWithBestUnits } from '@/shared/inventory/quantity-display';
import { convertToBaseUnits } from '@/shared/inventory/unit-conversion';
import { FormSection } from '@/shared/layout';
import { InventoryFieldList, InventoryFormPage } from '../../../shared';
import { useFulfillStockRequestLineAction } from '../../hooks/use-stock-actions';
import {
  fulfillStockRequestLineSchema,
  type FulfillStockRequestLineFormValues,
} from '../../schemas/stock-forms.schema';
import { useAuthStore } from '@/stores/auth-store';
import { StockRequestAllocationCandidatesTable } from './stock-request-allocation-candidates-table';

export function StockRequestFulfillPage() {
  const { requestId = '', lineId = '' } = useParams<{ requestId: string; lineId: string }>();
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const {
    data: request,
    isLoading,
    error,
    refetch,
  } = useGetStockRequestQuery(requestId, { skip: !requestId });
  const { data: locations = [] } = useListInventoryLocationOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { data: products = [] } = useListInventoryProductOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { onSubmit, isSubmitting } = useFulfillStockRequestLineAction(requestId);
  const { data: allocation } = useGetStockRequestLineAllocationQuery(
    { requestId, lineId },
    { skip: !requestId || !lineId },
  );

  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product] as const)),
    [products],
  );
  const locationNameById = useMemo(
    () => new Map(locations.map((location) => [location.id, location.name] as const)),
    [locations],
  );

  const line = request?.lines?.find((row) => row.id === lineId);
  const product = line ? productById.get(line.productId) : undefined;
  const sourceConversions = product?.unitConversions ?? [
    { unitOfMeasure: product?.unitOfMeasure ?? 0, factorToBase: '1' },
  ];
  const conversions = sourceConversions.map((item) => ({
    unitOfMeasure: item.unitOfMeasure,
    factorToBase: Number.parseInt(item.factorToBase, 10),
  }));
  const unitOptions = sourceConversions
    .map((item) => UNIT_OF_MEASURE_OPTIONS.find((option) => option.value === item.unitOfMeasure))
    .filter((item): item is (typeof UNIT_OF_MEASURE_OPTIONS)[number] => Boolean(item));
  const remaining = line
    ? Math.max(0, Number(line.requestedQuantity) - Number(line.fulfilledQuantity))
    : 0;

  const {
    control,
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FulfillStockRequestLineFormValues>({
    resolver: zodResolver(fulfillStockRequestLineSchema),
    defaultValues: {
      lineId,
      fromLocationId: '',
      fulfillQuantity: '',
      fulfillQuantityUnitOfMeasure: product?.unitOfMeasure ?? 0,
      notes: '',
    },
    mode: 'onSubmit',
  });
  const enteredQuantity = watch('fulfillQuantity');
  const selectedUnit = watch('fulfillQuantityUnitOfMeasure');

  const back = { to: `/inventory/stock-requests/issue/${requestId}`, label: 'Back to request' };

  if (!request || !line) {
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

  const sourceLocationId = request.requestedToLocationId ?? '';
  const sourceLocationName = sourceLocationId
    ? (locationNameById.get(sourceLocationId) ?? sourceLocationId)
    : '-';

  const submit = async (values: FulfillStockRequestLineFormValues) => {
    const sourceUnit = values.fulfillQuantityUnitOfMeasure ?? product?.unitOfMeasure ?? 0;
    const fulfillBase = convertToBaseUnits(
      Number.parseFloat(values.fulfillQuantity),
      sourceUnit,
      conversions,
    );
    const selectedCandidate = allocation?.candidates?.find(
      (candidate) => candidate.locationId === sourceLocationId,
    );
    const availableAtSource = Number(selectedCandidate?.availableQuantity ?? 0);
    const maxFulfillableNow = Math.max(0, Math.min(remaining, availableAtSource));
    if (fulfillBase > maxFulfillableNow) return;

    await onSubmit({
      lineId: values.lineId,
      fromLocationId: sourceLocationId,
      fulfillQuantity: String(fulfillBase),
      notes: values.notes,
    });
  };
  const selectedCandidate = (allocation?.candidates ?? []).find(
    (candidate) => candidate.locationId === sourceLocationId,
  );
  const availableAtSource = Number(selectedCandidate?.availableQuantity ?? 0);
  const maxFulfillableNow = Math.max(0, Math.min(remaining, availableAtSource));
  const sourceUnitForPreview = selectedUnit ?? product?.unitOfMeasure ?? 0;
  const enteredBase = enteredQuantity
    ? convertToBaseUnits(
        Number.parseFloat(enteredQuantity || '0'),
        sourceUnitForPreview,
        conversions,
      )
    : 0;
  const exceedsAvailable = enteredBase > maxFulfillableNow;

  return (
    <InventoryFormPage
      title="Fulfill stock request line"
      back={back}
      onSubmit={handleSubmit(submit)}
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
            {
              label: 'Requested',
              value: formatBaseQuantityWithBestUnits(line.requestedQuantity, conversions),
            },
            {
              label: 'Fulfilled',
              value: formatBaseQuantityWithBestUnits(line.fulfilledQuantity, conversions),
            },
            {
              label: 'Remaining',
              value: formatBaseQuantityWithBestUnits(String(remaining), conversions),
            },
          ]}
        />
      </FormSection>
      <FormSection title="Fulfillment details" columns={1}>
        <StockRequestAllocationCandidatesTable
          candidates={allocation?.candidates ?? []}
          locationNameById={locationNameById}
        />
        <Field>
          <FieldLabel>Issuing location</FieldLabel>
          <p className="text-sm">{sourceLocationName}</p>
          <p className="text-xs text-muted-foreground mt-1">
            Available at source: {availableAtSource} base | Max fulfillable now: {maxFulfillableNow}{' '}
            base
          </p>
        </Field>

        <div className="grid gap-3 md:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="fulfillQuantity">Fulfill quantity</FieldLabel>
            <Input
              id="fulfillQuantity"
              placeholder="e.g. 2"
              aria-invalid={!!errors.fulfillQuantity}
              {...register('fulfillQuantity')}
            />
            {errors.fulfillQuantity?.message ? (
              <p className="text-sm text-destructive">{errors.fulfillQuantity.message}</p>
            ) : null}
            {exceedsAvailable ? (
              <p className="text-sm text-destructive">
                Quantity exceeds available source stock for this request line.
              </p>
            ) : null}
          </Field>

          <Field>
            <FieldLabel htmlFor="fulfillQuantityUnitOfMeasure">Unit</FieldLabel>
            <Controller
              control={control}
              name="fulfillQuantityUnitOfMeasure"
              render={({ field }) => (
                <Select
                  value={String(field.value ?? product?.unitOfMeasure ?? 0)}
                  onValueChange={(value) => field.onChange(Number(value))}
                >
                  <SelectTrigger id="fulfillQuantityUnitOfMeasure">
                    <SelectValue placeholder="Select unit" />
                  </SelectTrigger>
                  <SelectContent>
                    {unitOptions.map((option) => (
                      <SelectItem key={option.value} value={String(option.value)}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="notes">Notes (optional)</FieldLabel>
          <Textarea id="notes" placeholder="Optional" {...register('notes')} />
        </Field>

        <input type="hidden" {...register('lineId')} />
        <input type="hidden" value={sourceLocationId} {...register('fromLocationId')} />
      </FormSection>
    </InventoryFormPage>
  );
}

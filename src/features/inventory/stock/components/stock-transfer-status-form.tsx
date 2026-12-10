import { useMemo, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatBaseQuantityWithBestUnits } from '@/shared/inventory/quantity-display';
import { STOCK_TRANSFER_STATUS_OPTIONS } from '../constants/stock-options';
import {
  updateStockTransferSchema,
  type UpdateStockTransferFormValues,
} from '../schemas/stock-forms.schema';
import type { StockTransfer } from '../types/inventory-stock.types';
import { FormSection } from '@/shared/layout';
import { InventoryFieldList, InventoryFormPage } from '../../shared';

interface StockTransferStatusFormProps {
  transfer: StockTransfer;
  onSubmit: (data: UpdateStockTransferFormValues) => Promise<void>;
  isSubmitting: boolean;
  title: string;
  submitButtonText: string;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  actions?: ReactNode;
  productNameById?: ReadonlyMap<string, string>;
  productConversionsById?: ReadonlyMap<string, { unitOfMeasure: number; factorToBase: string }[]>;
  locationNameById?: ReadonlyMap<string, string>;
}

export function StockTransferStatusForm({
  transfer,
  onSubmit,
  isSubmitting,
  title,
  submitButtonText,
  loading,
  error,
  onRetry,
  actions,
  productNameById,
  productConversionsById,
  locationNameById,
}: StockTransferStatusFormProps) {
  const defaultStatus = useMemo(() => transfer.status ?? 0, [transfer.status]);
  const requestedQuantity = useMemo(() => Number(transfer.quantity ?? '0'), [transfer.quantity]);
  const fulfilledQuantity = useMemo(
    () => Number(transfer.fulfilledQuantity ?? '0'),
    [transfer.fulfilledQuantity],
  );
  const remainingQuantity = Math.max(0, requestedQuantity - fulfilledQuantity);
  const acceptedQuantity = Number(transfer.acceptance?.totalAccepted ?? '0');
  const pendingAckQuantity = Number(transfer.acceptance?.pendingToAcknowledge ?? '0');

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<UpdateStockTransferFormValues>({
    resolver: zodResolver(updateStockTransferSchema),
    defaultValues: { status: defaultStatus, fulfillQuantity: '' },
    mode: 'onSubmit',
  });

  const productName = productNameById?.get(transfer.productId) ?? transfer.productId;
  const fromLocationName =
    locationNameById?.get(transfer.fromLocationId) ?? transfer.fromLocationId;
  const toLocationName = locationNameById?.get(transfer.toLocationId) ?? transfer.toLocationId;
  const productConversions = (productConversionsById?.get(transfer.productId) ?? []).map(
    (conversion) => ({
      unitOfMeasure: conversion.unitOfMeasure,
      factorToBase: Number.parseInt(conversion.factorToBase, 10),
    }),
  );

  return (
    <InventoryFormPage
      title={title}
      back={{ to: '/inventory/stock-transfers', label: 'Back to transfer shipments' }}
      onSubmit={handleSubmit(onSubmit)}
      submitLabel={submitButtonText}
      submittingLabel="Saving..."
      isSubmitting={isSubmitting}
      loading={loading}
      error={error}
      onRetry={onRetry}
      description="This step records what the source has dispatched. Receipt acknowledgement happens on the receiving screen."
      actions={actions}
    >
      <FormSection title="Transfer" columns={1}>
        <InventoryFieldList
          items={[
            { label: 'Product', value: productName },
            { label: 'From', value: fromLocationName },
            { label: 'To', value: toLocationName },
            {
              label: 'Quantity',
              value: formatBaseQuantityWithBestUnits(transfer.quantity, productConversions),
            },
            {
              label: 'Fulfilled',
              value: formatBaseQuantityWithBestUnits(
                transfer.fulfilledQuantity,
                productConversions,
              ),
            },
            {
              label: 'Remaining',
              value: formatBaseQuantityWithBestUnits(String(remainingQuantity), productConversions),
            },
            {
              label: 'Acknowledged Receipt',
              value: formatBaseQuantityWithBestUnits(String(acceptedQuantity), productConversions),
            },
            {
              label: 'Pending Receipt Ack',
              value: formatBaseQuantityWithBestUnits(
                String(pendingAckQuantity),
                productConversions,
              ),
            },
          ]}
        />
      </FormSection>
      <FormSection title="Dispatch" columns={1}>
        <Field>
          <FieldLabel htmlFor="fulfillQuantity">Fulfill Quantity (optional)</FieldLabel>
          <Controller
            control={control}
            name="fulfillQuantity"
            render={({ field }) => (
              <Input
                id="fulfillQuantity"
                inputMode="numeric"
                min={0}
                max={remainingQuantity}
                placeholder="0"
                aria-invalid={!!errors.fulfillQuantity}
                value={field.value ?? ''}
                onChange={field.onChange}
              />
            )}
          />
          {errors.fulfillQuantity?.message ? (
            <p className="text-sm text-destructive">{errors.fulfillQuantity.message}</p>
          ) : null}
        </Field>
        <Field>
          <FieldLabel htmlFor="status">Status</FieldLabel>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Select
                value={String(field.value ?? 0)}
                onValueChange={(value) => field.onChange(Number(value))}
              >
                <SelectTrigger id="status" aria-invalid={!!errors.status}>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {STOCK_TRANSFER_STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={String(option.value)}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.status?.message ? (
            <p className="text-sm text-destructive">{errors.status.message}</p>
          ) : null}
        </Field>
      </FormSection>
    </InventoryFormPage>
  );
}

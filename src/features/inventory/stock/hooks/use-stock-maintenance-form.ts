import { useCallback, useMemo } from 'react';
import {
  useCreateStockMaintenanceRecordMutation,
  useResolveStockMaintenanceRecordMutation,
} from '@/features/inventory/api';
import { useEntityForm } from '@/shared/forms';
import { useInventoryFormSubmit } from '../../shared';
import type { ResolveStockMaintenanceFormValues } from '../schemas/stock-forms.schema';
import {
  EMPTY_MAINTENANCE_RESOLUTION,
  EMPTY_STOCK_MAINTENANCE,
  MAINTENANCE_RESOLUTION_FIELD_NAMES,
  STOCK_MAINTENANCE_FIELD_NAMES,
  resolveStockMaintenanceSchema,
  stockMaintenanceFields,
  stockMaintenanceFormSchema,
  toStockMaintenanceInput,
  type StockMaintenanceFormValues,
} from '../utils/stock-maintenance-form';
import { useStockFormLookups } from './use-stock-form-lookups';

export const STOCK_MAINTENANCE_PATH = '/inventory/stock-maintenance';

/** Create a maintenance record (damaged, missing or in-repair stock). */
export function useStockMaintenanceForm() {
  const { itemFieldOptions } = useStockFormLookups();
  const form = useEntityForm({
    schema: stockMaintenanceFormSchema,
    defaultValues: EMPTY_STOCK_MAINTENANCE,
  });
  const fields = useMemo(() => stockMaintenanceFields(itemFieldOptions), [itemFieldOptions]);
  const [createRecord] = useCreateStockMaintenanceRecordMutation();
  const save = useCallback(
    (values: StockMaintenanceFormValues) => createRecord(toStockMaintenanceInput(values)).unwrap(),
    [createRecord],
  );
  const submit = useInventoryFormSubmit(form, {
    fieldNames: STOCK_MAINTENANCE_FIELD_NAMES,
    save,
    successMessage: 'Stock maintenance record created successfully',
    redirectTo: STOCK_MAINTENANCE_PATH,
  });
  return { form, fields, ...submit };
}

/** Resolve an open maintenance record (returned and disposed quantities). */
export function useStockMaintenanceResolveForm(id: string) {
  const form = useEntityForm({
    schema: resolveStockMaintenanceSchema,
    defaultValues: EMPTY_MAINTENANCE_RESOLUTION,
  });
  const [resolveRecord] = useResolveStockMaintenanceRecordMutation();
  const save = useCallback(
    (body: ResolveStockMaintenanceFormValues) => resolveRecord({ id, body }).unwrap(),
    [id, resolveRecord],
  );
  const submit = useInventoryFormSubmit(form, {
    fieldNames: MAINTENANCE_RESOLUTION_FIELD_NAMES,
    save,
    successMessage: 'Stock maintenance record resolved successfully',
    redirectTo: STOCK_MAINTENANCE_PATH,
  });
  return { form, ...submit };
}

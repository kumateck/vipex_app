import { z } from 'zod';
import type { FormFieldConfig } from '@/shared/forms';

export const inventoryTaskFormSchema = z.object({
  taskType: z.string().min(1, 'Required'),
  productId: z.string(),
  fromLocationId: z.string(),
  toLocationId: z.string(),
  plannedQuantity: z.string(),
  notes: z.string(),
});

export type InventoryTaskFormValues = z.infer<typeof inventoryTaskFormSchema>;

export const DEFAULT_INVENTORY_TASK: InventoryTaskFormValues = {
  taskType: '1',
  productId: '',
  fromLocationId: '',
  toLocationId: '',
  plannedQuantity: '1',
  notes: '',
};

export const INVENTORY_TASK_FIELDS: FormFieldConfig<InventoryTaskFormValues>[] = [
  { type: 'text', name: 'taskType', label: 'Task Type', required: true },
  { type: 'text', name: 'productId', label: 'Product ID' },
  { type: 'text', name: 'fromLocationId', label: 'From Location ID' },
  { type: 'text', name: 'toLocationId', label: 'To Location ID' },
  { type: 'text', name: 'plannedQuantity', label: 'Planned Quantity' },
  { type: 'textarea', name: 'notes', label: 'Notes' },
];

export const INVENTORY_TASK_FIELD_NAMES = Object.keys(DEFAULT_INVENTORY_TASK);

/** Same body as before: blank ids as `null`, blank notes left out. */
export function toInventoryTaskInput(values: InventoryTaskFormValues) {
  return {
    taskType: Number(values.taskType),
    productId: values.productId || null,
    fromLocationId: values.fromLocationId || null,
    toLocationId: values.toLocationId || null,
    plannedQuantity: values.plannedQuantity,
    notes: values.notes || undefined,
  };
}

/** Record-scan form on the task detail page. */
export const inventoryTaskScanSchema = z.object({
  scanCode: z.string().min(1, 'Required'),
  quantity: z.string().min(1, 'Required'),
});

export type InventoryTaskScanValues = z.infer<typeof inventoryTaskScanSchema>;

export const EMPTY_TASK_SCAN: InventoryTaskScanValues = { scanCode: '', quantity: '1' };

export const INVENTORY_TASK_SCAN_FIELDS: FormFieldConfig<InventoryTaskScanValues>[] = [
  { type: 'text', name: 'scanCode', label: 'Scan code', required: true },
  { type: 'text', name: 'quantity', label: 'Quantity', required: true },
];

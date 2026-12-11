import { useEntityForm } from '@/shared/forms';
import {
  EMPTY_TASK_SCAN,
  inventoryTaskScanSchema,
  type InventoryTaskScanValues,
} from '../utils/inventory-task-form';
import { useTaskScan } from './use-inventory-detail-actions';

/** Record-scan form: same call and toasts as before; clears to quantity 1 after a scan. */
export function useInventoryTaskScanForm(taskId: string) {
  const { scan, scanning } = useTaskScan(taskId);
  const form = useEntityForm({ schema: inventoryTaskScanSchema, defaultValues: EMPTY_TASK_SCAN });
  const onSubmit = form.handleSubmit(async (values: InventoryTaskScanValues) => {
    if (await scan(values.scanCode, values.quantity)) form.reset(EMPTY_TASK_SCAN);
  });
  return { form, onSubmit, scanning };
}

import { memo } from 'react';
import { FormProvider } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { FormFields } from '@/shared/forms';
import { FormSection } from '@/shared/layout';
import { useInventoryTaskScanForm } from '../../hooks/use-inventory-task-scan-form';
import { INVENTORY_TASK_SCAN_FIELDS } from '../../utils/inventory-task-form';

/** "Record scan" section on the task detail page, built from the shared form builder. */
export const InventoryTaskScanForm = memo(function InventoryTaskScanForm({
  taskId,
}: {
  taskId: string;
}) {
  const { form, onSubmit, scanning } = useInventoryTaskScanForm(taskId);
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={onSubmit}>
        <FormSection title="Record scan" columns={1}>
          <div className="grid items-end gap-layout md:grid-cols-[2fr_1fr_auto]">
            <FormFields fields={INVENTORY_TASK_SCAN_FIELDS} columns={2} className="md:col-span-2" />
            <Button type="submit" disabled={scanning}>
              Add scan
            </Button>
          </div>
        </FormSection>
      </form>
    </FormProvider>
  );
});

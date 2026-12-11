import { InventoryFieldsFormPage } from '../../../shared';
import { useInventoryTaskForm } from '../../hooks/use-inventory-admin-forms';
import { INVENTORY_TASK_FIELDS } from '../../utils/inventory-task-form';

const BACK = { to: '/inventory/tasks', label: 'Inventory tasks' };

/** New inventory task, built from the shared form builder. */
export function InventoryTaskCreatePage() {
  const task = useInventoryTaskForm();
  return (
    <InventoryFieldsFormPage
      {...task}
      fields={INVENTORY_TASK_FIELDS}
      title="New inventory task"
      back={BACK}
      sectionTitle="Task"
      submitLabel="Create Task"
    />
  );
}

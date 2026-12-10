import { InventoryTaskStatus, InventoryTaskType } from '@/db/schemas/enums';
import type { StatusTone } from '@/shared/layout';

export const INVENTORY_TASK_STATUS: Record<number, { label: string; tone: StatusTone }> = {
  [InventoryTaskStatus.OPEN]: { label: 'Open', tone: 'info' },
  [InventoryTaskStatus.IN_PROGRESS]: { label: 'In progress', tone: 'warning' },
  [InventoryTaskStatus.COMPLETED]: { label: 'Completed', tone: 'success' },
  [InventoryTaskStatus.CANCELLED]: { label: 'Cancelled', tone: 'neutral' },
};

export const INVENTORY_TASK_TYPE: Record<number, string> = {
  [InventoryTaskType.PICK]: 'Pick',
  [InventoryTaskType.PACK]: 'Pack',
  [InventoryTaskType.DISPATCH]: 'Dispatch',
  [InventoryTaskType.CYCLE_COUNT]: 'Cycle count',
};

/** Label for a task status; unknown values show the raw number, as before. */
export function taskStatus(status: number) {
  return INVENTORY_TASK_STATUS[status] ?? { label: String(status), tone: 'neutral' as const };
}

export function taskTypeLabel(taskType: number): string {
  return INVENTORY_TASK_TYPE[taskType] ?? String(taskType);
}

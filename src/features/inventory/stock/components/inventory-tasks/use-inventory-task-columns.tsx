import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import type { VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { InventoryTask } from '../../types/inventory-stock.types';
import { taskStatus, taskTypeLabel } from '../../utils/inventory-task-labels';

interface Options {
  isUpdating: boolean;
  onStart: (id: string) => void;
  onComplete: (id: string) => void;
}

/** Same columns and row actions as before, with readable type and status labels. */
export function useInventoryTaskColumns({ isUpdating, onStart, onComplete }: Options) {
  return useMemo<VxColumnDef<InventoryTask>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'Task',
        enableHiding: false,
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.id}</span>,
      },
      {
        id: 'type',
        accessorFn: (task) => taskTypeLabel(task.taskType),
        header: 'Type',
      },
      {
        id: 'status',
        accessorFn: (task) => taskStatus(task.status).label,
        header: 'Status',
        cell: ({ row }) => {
          const status = taskStatus(row.original.status);
          return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
        },
      },
      {
        id: 'planned',
        accessorFn: (task) => Number(task.plannedQuantity),
        header: 'Planned',
        cell: ({ row }) => <span className="tabular-nums">{row.original.plannedQuantity}</span>,
      },
      {
        id: 'processed',
        accessorFn: (task) => Number(task.processedQuantity),
        header: 'Processed',
        cell: ({ row }) => <span className="tabular-nums">{row.original.processedQuantity}</span>,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to={`/inventory/tasks/view/${row.original.id}`}>View</Link>
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={isUpdating}
              onClick={() => onStart(row.original.id)}
            >
              Start
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={isUpdating}
              onClick={() => onComplete(row.original.id)}
            >
              Complete
            </Button>
          </div>
        ),
      },
    ],
    [isUpdating, onStart, onComplete],
  );
}

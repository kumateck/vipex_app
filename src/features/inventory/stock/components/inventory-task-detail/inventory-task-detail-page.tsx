import { useParams } from 'react-router-dom';
import { useGetInventoryTaskQuery } from '@/features/inventory/api';
import { ClientDataTable, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { DetailPage, StatusBadge } from '@/shared/layout';
import { taskStatus, taskTypeLabel } from '../../utils/inventory-task-labels';
import { InventoryTaskScanForm } from './inventory-task-scan-form';

type Task = NonNullable<ReturnType<typeof useGetInventoryTaskQuery>['data']>;
type Scan = NonNullable<Task['scans']>[number];

const SCAN_COLUMNS: VxColumnDef<Scan>[] = [
  { accessorKey: 'scanCode', header: 'Scan code' },
  {
    id: 'quantity',
    header: 'Quantity',
    cell: ({ row }) => <span className="tabular-nums">{row.original.quantity}</span>,
  },
  { id: 'scannedAt', header: 'Scanned', cell: ({ row }) => tableDateTime(row.original.scannedAt) },
];

/** Inventory task (ERP detail template): key figures, record a scan, scan history. */
export function InventoryTaskDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const query = useGetInventoryTaskQuery(id, { skip: !id });
  if (!id) return null;
  const task = query.data;
  const status = task ? taskStatus(task.status) : null;

  return (
    <DetailPage
      title={`Task ${task?.id ?? id}`}
      back={{ to: '/inventory/tasks', label: 'Inventory tasks' }}
      status={status ? <StatusBadge tone={status.tone}>{status.label}</StatusBadge> : null}
      loading={query.isLoading}
      error={query.error}
      onRetry={() => void query.refetch()}
      summary={[
        { label: 'Type', value: task ? taskTypeLabel(task.taskType) : '-' },
        { label: 'Planned', value: task?.plannedQuantity ?? '0' },
        { label: 'Processed', value: task?.processedQuantity ?? '0' },
      ]}
    >
      <InventoryTaskScanForm taskId={id} />
      <ClientDataTable
        label="Scans"
        columns={SCAN_COLUMNS}
        getRowId={(row) => row.id}
        rows={task?.scans}
        emptyTitle="No scans yet"
      />
    </DetailPage>
  );
}

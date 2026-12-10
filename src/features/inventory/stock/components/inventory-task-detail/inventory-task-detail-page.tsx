import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useGetInventoryTaskQuery } from '@/features/inventory/api';
import { ClientDataTable, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { DetailPage, FormSection, StatusBadge } from '@/shared/layout';
import { useTaskScan } from '../../hooks/use-inventory-detail-actions';
import { taskStatus, taskTypeLabel } from '../../utils/inventory-task-labels';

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
  const { scan, scanning } = useTaskScan(id);
  const [scanCode, setScanCode] = useState('');
  const [quantity, setQuantity] = useState('1');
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
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (await scan(scanCode, quantity)) {
            setScanCode('');
            setQuantity('1');
          }
        }}
      >
        <FormSection title="Record scan" columns={3}>
          <div className="space-y-1.5">
            <Label htmlFor="task-scan-code">Scan code</Label>
            <Input
              id="task-scan-code"
              value={scanCode}
              onChange={(e) => setScanCode(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="task-scan-quantity">Quantity</Label>
            <Input
              id="task-scan-quantity"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={scanning}>
              Add scan
            </Button>
          </div>
        </FormSection>
      </form>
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

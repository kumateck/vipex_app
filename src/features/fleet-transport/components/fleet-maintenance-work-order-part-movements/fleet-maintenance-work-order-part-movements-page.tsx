import { useMemo, useState } from 'react';
import { ClientDataTable, StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import {
  useListFleetMaintenanceWorkOrderPartMovementsQuery,
  useListFleetMaintenanceWorkOrdersQuery,
  type FleetMaintenanceWorkOrderPartMovement,
} from '../../api/fleet-transport.api';
import { partMovementTypeLabel } from '../../utils/fleet-labels';
import { FleetPicker, LIMIT_OPTIONS } from '../fleet-shared';

type Row = FleetMaintenanceWorkOrderPartMovement;
const getRowId = (row: Row) => row.id;

const COLUMNS: VxColumnDef<Row>[] = [
  {
    id: 'part',
    accessorKey: 'partName',
    header: 'Part',
    enableHiding: false,
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Name', value: row.original.partName, strong: true },
          { label: 'SKU', value: row.original.partSku },
        ]}
      />
    ),
  },
  {
    id: 'movement',
    accessorFn: (row) => partMovementTypeLabel(row.movementType),
    header: 'Movement',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-36"
        lines={[
          { label: 'Type', value: partMovementTypeLabel(row.original.movementType), strong: true },
          { label: 'Qty', value: `${row.original.quantity} ${row.original.partUnit}` },
          { label: 'Unit cost', value: row.original.unitCostPsw.toLocaleString() },
        ]}
      />
    ),
  },
  {
    id: 'recorded',
    accessorKey: 'movedAt',
    header: 'Recorded',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-40"
        lines={[
          { label: 'At', value: tableDateTime(row.original.movedAt), strong: true },
          { label: 'By', value: row.original.movedByName ?? row.original.movedBy },
        ]}
      />
    ),
  },
  { id: 'note', header: 'Note', cell: ({ row }) => row.original.note ?? '-' },
];

/** Parts issued and received against one work order (ERP list template). */
export function FleetMaintenanceWorkOrderPartMovementsPage() {
  const [workOrderId, setWorkOrderId] = useState('');
  const [limit, setLimit] = useState('200');
  const { data: workOrders = [] } = useListFleetMaintenanceWorkOrdersQuery();
  const query = useListFleetMaintenanceWorkOrderPartMovementsQuery(
    { id: workOrderId, limit: Number(limit) },
    { skip: !workOrderId },
  );
  const workOrderOptions = useMemo(
    () =>
      workOrders.map((order) => ({
        value: order.id,
        label: `${order.workOrderNo} - ${order.title}`,
      })),
    [workOrders],
  );

  return (
    <ListPage
      title="Work order part movements"
      description="Parts issue and receive history for one work order."
      back={{ to: '/fleet-transport/maintenance/work-orders', label: 'Work orders' }}
    >
      <ClientDataTable
        label="Work order part movements"
        tableId="fleet-work-order-part-movements"
        columns={COLUMNS}
        getRowId={getRowId}
        rows={workOrderId ? query.data : undefined}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Failed to load movement history.' : null}
        onRetry={query.refetch}
        emptyTitle={
          workOrderId
            ? 'No movement history found for this work order'
            : 'Select a work order to load movement history'
        }
        toolbar={
          <FilterBar>
            <FleetPicker
              label="Work order"
              placeholder="Select work order"
              value={workOrderId}
              onChange={setWorkOrderId}
              options={workOrderOptions}
            />
            <FleetPicker
              label="Limit"
              placeholder="Limit"
              value={limit}
              onChange={setLimit}
              options={LIMIT_OPTIONS}
              className="w-40"
            />
          </FilterBar>
        }
      />
    </ListPage>
  );
}

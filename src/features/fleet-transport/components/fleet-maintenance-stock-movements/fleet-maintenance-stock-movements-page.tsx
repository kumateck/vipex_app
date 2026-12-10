import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable, StackedCell, tableDateTime, type VxColumnDef } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import {
  useListFleetMaintenancePartMovementsQuery,
  useListFleetMaintenancePartsQuery,
  type FleetMaintenancePartMovement,
} from '../../api/fleet-transport.api';
import { partMovementTypeLabel } from '../../utils/fleet-labels';
import { FleetPicker } from '../fleet-shared';

const getRowId = (row: FleetMaintenancePartMovement) => row.id;

const COLUMNS: VxColumnDef<FleetMaintenancePartMovement>[] = [
  {
    id: 'type',
    accessorFn: (row) => partMovementTypeLabel(row.movementType),
    header: 'Type',
  },
  {
    id: 'quantity',
    accessorKey: 'quantity',
    header: 'Quantity',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-32"
        lines={[
          { label: 'Qty', value: String(row.original.quantity), strong: true },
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

/** Part stock movement history (ERP list template): pick a part, same 20 latest rows as before. */
export function FleetMaintenanceStockMovementsPage() {
  const { data: partsRes } = useListFleetMaintenancePartsQuery({ pageSize: 100 });
  const [partId, setPartId] = useState('');
  const query = useListFleetMaintenancePartMovementsQuery(
    { partId, pageSize: 20 },
    { skip: !partId },
  );
  const partOptions = useMemo(
    () =>
      (partsRes?.data ?? []).map((part) => ({
        value: part.id,
        label: `${part.sku} - ${part.name}`,
      })),
    [partsRes?.data],
  );

  return (
    <ListPage
      title="Stock movement history"
      description="Stock in, stock out and adjustments for one maintenance part."
      back={{ to: '/fleet-transport/maintenance', label: 'Maintenance dashboard' }}
      actions={
        <Button asChild>
          <Link to="/fleet-transport/maintenance/parts/movements/new">Post movement</Link>
        </Button>
      }
    >
      <ClientDataTable
        label="Part stock movements"
        tableId="fleet-part-movements"
        columns={COLUMNS}
        getRowId={getRowId}
        rows={partId ? query.data?.data : undefined}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Movement history could not be loaded.' : null}
        onRetry={query.refetch}
        emptyTitle={partId ? 'No movement history yet' : 'Select a part to view history'}
        toolbar={
          <FilterBar>
            <FleetPicker
              label="Part"
              placeholder="Select part"
              value={partId}
              onChange={setPartId}
              options={partOptions}
            />
          </FilterBar>
        }
      />
    </ListPage>
  );
}

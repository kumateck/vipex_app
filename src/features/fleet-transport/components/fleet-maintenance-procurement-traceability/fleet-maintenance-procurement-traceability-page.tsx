import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useListBranchOptionsQuery } from '@/features/branches';
import { ClientDataTable, StackedCell, type VxColumnDef } from '@/shared/datatable';
import { ALL, FilterBar, FilterSelect, ListPage, StatusBadge, SummaryStrip } from '@/shared/layout';
import {
  useGetFleetMaintenanceProcurementTraceabilityQuery,
  type FleetMaintenanceProcurementTraceabilityRow as Row,
} from '../../api/fleet-transport.api';
import { FleetPicker } from '../fleet-shared';

const DEMAND_STATUS: Record<number, string> = {
  0: 'Open',
  1: 'Approved',
  2: 'Rejected',
  3: 'Converted',
};
const demandStatus = (value: number | null) =>
  value === null || value === undefined ? '-' : (DEMAND_STATUS[value] ?? String(value));
const LIMIT = [50, 100, 200, 500].map((value) => ({
  value: String(value),
  label: `Up to ${value} parts`,
}));
const rowId = (row: Row) => row.partId;

const COLUMNS: VxColumnDef<Row>[] = [
  {
    id: 'part',
    accessorKey: 'name',
    header: 'Part',
    enableHiding: false,
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Name', value: row.original.name, strong: true },
          { label: 'SKU', value: row.original.sku },
          { label: 'On hand', value: `${row.original.qtyOnHand} ${row.original.unit}` },
          { label: 'Reorder', value: row.original.reorderLevel },
        ]}
      />
    ),
  },
  {
    id: 'documents',
    accessorKey: 'latestDemandNo',
    header: 'Documents',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          {
            label: 'Demand',
            value: `${row.original.latestDemandNo ?? '-'} (${demandStatus(row.original.latestDemandStatus)})`,
          },
          { label: 'PO', value: row.original.latestPoNo },
        ]}
      />
    ),
  },
  {
    id: 'quantity',
    accessorKey: 'orderedQty',
    header: 'Quantity',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Ordered', value: row.original.orderedQty },
          { label: 'Received', value: row.original.receivedQty },
          { label: 'Issued', value: row.original.issuedQty },
          { label: 'Receipt gap', value: row.original.receiptGapQty, strong: true },
        ]}
      />
    ),
  },
  {
    id: 'gate',
    accessorKey: 'approvalGatePassed',
    header: 'Approval gate',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          {
            label: 'Gate',
            value: (
              <StatusBadge tone={row.original.approvalGatePassed ? 'success' : 'danger'}>
                {row.original.approvalGatePassed ? 'Passed' : 'Blocked'}
              </StatusBadge>
            ),
          },
          { label: 'Reason', value: row.original.blockedReason },
        ]}
      />
    ),
  },
];

/** Low stock to demand, PO, receipt and issue, per fleet part. */
export function FleetMaintenanceProcurementTraceabilityPage() {
  const [branchId, setBranchId] = useState(ALL);
  const [limit, setLimit] = useState('100');
  const { data: branches = [] } = useListBranchOptionsQuery();
  const query = useGetFleetMaintenanceProcurementTraceabilityQuery({
    branchId: branchId === ALL ? undefined : branchId,
    limit: Number(limit) || 100,
  });
  const branchOptions = useMemo(
    () => branches.map((branch) => ({ value: branch.id, label: branch.name })),
    [branches],
  );
  const summary = query.data?.summary;

  return (
    <ListPage
      title="Maintenance procurement traceability"
      description="Each fleet part from low stock through demand, purchase order and receipt."
      back={{ to: '/fleet-transport/maintenance', label: 'Maintenance' }}
      error={query.error}
      onRetry={query.refetch}
      actions={
        <Button asChild variant="outline">
          <Link to="/fleet-transport/maintenance/procurement/reorder">Run reorder job</Link>
        </Button>
      }
      aboveTable={
        <SummaryStrip
          items={[
            { label: 'Total parts', value: summary?.totalParts ?? 0 },
            { label: 'Below reorder', value: summary?.belowReorder ?? 0, tone: 'warning' },
            { label: 'Demand created', value: summary?.demandCreated ?? 0 },
            { label: 'Demand approved', value: summary?.demandApproved ?? 0 },
            { label: 'PO raised', value: summary?.poRaised ?? 0 },
            { label: 'Fully received', value: summary?.fullyReceived ?? 0, tone: 'success' },
          ]}
        />
      }
    >
      <ClientDataTable
        label="Traceability lines"
        tableId="fleet-procurement-traceability"
        columns={COLUMNS}
        getRowId={rowId}
        rows={query.data?.data}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        emptyTitle="No traceability lines found"
        toolbar={
          <FilterBar>
            <FilterSelect
              label="Branch"
              allLabel="All branches"
              value={branchId}
              onChange={setBranchId}
              options={branchOptions}
            />
            <FleetPicker
              label="Limit"
              placeholder="Limit"
              className="w-40"
              value={limit}
              onChange={setLimit}
              options={LIMIT}
            />
          </FilterBar>
        }
      />
    </ListPage>
  );
}

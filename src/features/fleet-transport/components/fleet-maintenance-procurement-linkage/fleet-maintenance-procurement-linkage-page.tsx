import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { ClientDataTable, StackedCell, type VxColumnDef } from '@/shared/datatable';
import { FilterBar, ListPage, SummaryStrip } from '@/shared/layout';
import {
  useListFleetLowStockProcurementCandidatesQuery,
  useRunFleetLowStockAlertJobMutation,
} from '../../api/fleet-transport.api';
import { FleetPicker } from '../fleet-shared';

type Candidate = NonNullable<
  ReturnType<typeof useListFleetLowStockProcurementCandidatesQuery>['data']
>['data'][number];

const LIMIT = [20, 50, 100, 200, 500].map((value) => ({
  value: String(value),
  label: `Up to ${value} parts`,
}));
const candidateId = (row: Candidate) => row.partId;
const COLUMNS: VxColumnDef<Candidate>[] = [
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
        ]}
      />
    ),
  },
  {
    id: 'stock',
    accessorKey: 'qtyOnHand',
    header: 'Stock',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'On hand', value: `${row.original.qtyOnHand} ${row.original.unit}` },
          { label: 'Reorder', value: row.original.reorderLevel },
          { label: 'Suggested', value: row.original.suggestedQty, strong: true },
        ]}
      />
    ),
  },
  {
    id: 'amount',
    accessorKey: 'suggestedAmountPsw',
    header: 'Amount',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Avg unit cost', value: row.original.averageUnitCostPsw.toLocaleString() },
          {
            label: 'Suggested',
            value: row.original.suggestedAmountPsw.toLocaleString(),
            strong: true,
          },
        ]}
      />
    ),
  },
];

/** Low-stock fleet parts suggested for procurement, and the low-stock alert hook. */
export function FleetMaintenanceProcurementLinkagePage() {
  const [limit, setLimit] = useState('100');
  const [multiplier, setMultiplier] = useState('1');
  const query = useListFleetLowStockProcurementCandidatesQuery({
    limit: Number(limit) || 100,
    replenishMultiplier: multiplier.trim() ? Number(multiplier) : 1,
  });
  const [runLowStockJob, { isLoading: running }] = useRunFleetLowStockAlertJobMutation();

  const onRunLowStock = async () => {
    try {
      const result = await runLowStockJob(undefined).unwrap();
      toast.success(
        `Low-stock hook done. Parts ${result.lowStockParts}, recipients ${result.recipients}, email sent ${result.emailSent}.`,
      );
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to run low-stock hook');
    }
  };

  return (
    <ListPage
      title="Maintenance procurement linkage"
      description="Fleet parts below reorder level, with suggested quantities and amounts."
      back={{ to: '/fleet-transport/maintenance', label: 'Maintenance' }}
      error={query.error}
      onRetry={query.refetch}
      actions={
        <>
          <Button variant="outline" onClick={onRunLowStock} disabled={running}>
            Run low-stock hook
          </Button>
          <Button asChild variant="outline">
            <Link to="/fleet-transport/maintenance/procurement/traceability">Traceability</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/fleet-transport/maintenance/procurement/reorder">Run reorder</Link>
          </Button>
          <Button asChild>
            <Link to="/procurement/demands/fleet-low-stock">Continue in procurement</Link>
          </Button>
        </>
      }
      aboveTable={
        <SummaryStrip
          items={[
            { label: 'Suggested candidates', value: query.data?.summary.totalCandidates ?? 0 },
            {
              label: 'Total suggested amount',
              value: (query.data?.summary.totalSuggestedAmountPsw ?? 0).toLocaleString(),
            },
          ]}
        />
      }
    >
      <ClientDataTable
        label="Low-stock procurement candidates"
        tableId="fleet-procurement-linkage"
        columns={COLUMNS}
        getRowId={candidateId}
        rows={query.data?.data}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        emptyTitle="No low-stock procurement candidates"
        toolbar={
          <FilterBar>
            <FleetPicker
              label="Candidate limit"
              placeholder="Candidate limit"
              className="w-40"
              value={limit}
              onChange={setLimit}
              options={LIMIT}
            />
            <Input
              aria-label="Replenish multiplier"
              placeholder="Replenish multiplier"
              className="w-40"
              type="number"
              min={1}
              max={5}
              value={multiplier}
              onChange={(event) => setMultiplier(event.target.value)}
            />
          </FilterBar>
        }
      />
    </ListPage>
  );
}

import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable, StackedCell, type VxColumnDef } from '@/shared/datatable';
import { ListPage, StatusBadge } from '@/shared/layout';
import { useListProcurementFleetPoliciesQuery } from '../../api/procurement.api';

type FleetPolicyRow = NonNullable<
  ReturnType<typeof useListProcurementFleetPoliciesQuery>['data']
>[number];

const URGENCY_LABELS = ['Low', 'Normal', 'High', 'Critical'];
const urgencyLabel = (value: number) => URGENCY_LABELS[value] ?? 'Unknown';
const getRowId = (row: FleetPolicyRow) => row.id;

const COLUMNS: VxColumnDef<FleetPolicyRow>[] = [
  {
    id: 'scope',
    header: 'Scope',
    accessorFn: (row) => (row.branchId ? `Branch ${row.branchId}` : 'Global'),
  },
  {
    id: 'supplier',
    header: 'Preferred supplier',
    accessorFn: (row) => row.preferredSupplierName ?? row.preferredSupplierId ?? 'None',
  },
  {
    // Demand rule group: urgency and replenish multiplier.
    id: 'rule',
    header: 'Demand rule',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Urgency', value: urgencyLabel(row.original.demandUrgency), strong: true },
          { label: 'Replenish multiplier', value: String(row.original.replenishMultiplier) },
        ]}
      />
    ),
  },
  {
    id: 'status',
    header: 'Status',
    accessorFn: (row) => (row.isActive ? 'Active' : 'Inactive'),
    cell: ({ row }) => (
      <StatusBadge tone={row.original.isActive ? 'success' : 'neutral'}>
        {row.original.isActive ? 'Active' : 'Inactive'}
      </StatusBadge>
    ),
  },
  { id: 'note', header: 'Note', cell: ({ row }) => row.original.note ?? '—' },
  {
    id: 'actions',
    header: 'Action',
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) => (
      <Button asChild variant="outline" size="sm">
        <Link to={`/procurement/fleet-policies/edit/${row.original.id}`}>Edit</Link>
      </Button>
    ),
  },
];

/** Fleet procurement policy rules (ERP list template). The endpoint returns every rule unpaged. */
export function ProcurementFleetPoliciesListPage() {
  const { data = [], isLoading, error, refetch } = useListProcurementFleetPoliciesQuery();

  return (
    <ListPage
      title="Fleet Procurement Policy Rules"
      description="Preferred supplier, urgency and replenish multiplier for fleet low-stock demands."
      actions={
        <Button asChild>
          <Link to="/procurement/fleet-policies/new">Create policy rule</Link>
        </Button>
      }
    >
      <ClientDataTable
        label="Fleet procurement policy rules"
        tableId="procurement-fleet-policies"
        columns={COLUMNS}
        getRowId={getRowId}
        rows={data}
        loading={isLoading}
        error={error ? 'Policy rules could not be loaded.' : null}
        onRetry={() => void refetch()}
        emptyTitle="No fleet procurement policy rules yet."
      />
    </ListPage>
  );
}

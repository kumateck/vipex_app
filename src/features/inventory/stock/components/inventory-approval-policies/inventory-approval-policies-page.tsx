import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable, type VxColumnDef } from '@/shared/datatable';
import { ListPage } from '@/shared/layout';
import { useListInventoryApprovalPoliciesQuery } from '@/features/inventory/api';
import type { InventoryApprovalPolicy } from '@/features/inventory/stock/types/inventory-stock.types';
import { useAuthStore } from '@/stores/auth-store';

const getRowId = (row: InventoryApprovalPolicy) => row.id;

const COLUMNS: VxColumnDef<InventoryApprovalPolicy>[] = [
  { id: 'entityType', accessorKey: 'entityType', header: 'Entity Type', enableHiding: false },
  {
    id: 'amountRange',
    accessorKey: 'minAmount',
    header: 'Amount Range',
    cell: ({ row }) => `${row.original.minAmount} - ${row.original.maxAmount ?? 'No upper limit'}`,
  },
  { id: 'slaHours', accessorKey: 'slaHours', header: 'SLA (hrs)' },
  {
    id: 'active',
    accessorKey: 'active',
    header: 'Active',
    cell: ({ row }) => (row.original.active ? 'Yes' : 'No'),
  },
];

export function InventoryApprovalPoliciesPage() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const {
    data = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = useListInventoryApprovalPoliciesQuery({ companyId: companyId ?? '' }, { skip: !companyId });

  return (
    <ListPage
      title="Inventory approval policies"
      actions={
        <>
          <Button asChild variant="outline">
            <Link to="/inventory/approval-requests">Approval Requests</Link>
          </Button>
          <Button asChild>
            <Link to="/inventory/approval-policies/new">New Approval Policy</Link>
          </Button>
        </>
      }
    >
      <ClientDataTable
        label="Inventory approval policies"
        tableId="inventory-approval-policies"
        columns={COLUMNS}
        getRowId={getRowId}
        rows={data}
        loading={isLoading || !companyId}
        refreshing={isFetching && !isLoading}
        error={error ? 'Approval policies could not be loaded.' : null}
        onRetry={() => void refetch()}
        emptyTitle="No approval policies yet."
      />
    </ListPage>
  );
}

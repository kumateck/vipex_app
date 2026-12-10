import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  useServerTable,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar, ListPage, StatusBadge } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  useListProcurementSuppliersQuery,
  type ProcurementSupplier,
} from '../../api/procurement.api';
import { useToggleSupplierActive } from '../../hooks/use-toggle-supplier-active';

const getRowId = (row: ProcurementSupplier) => row.id;
const orDash = (value: string | null | undefined) => value ?? '-';

/** Suppliers (ERP list template). Server search and paging, Edit and activate/deactivate as before. */
export function ProcurementSuppliersListPage() {
  const table = useServerTable();
  const result = useListProcurementSuppliersQuery(table.request);
  const { toggle, updating } = useToggleSupplierActive();

  const columns = useMemo<VxColumnDef<ProcurementSupplier>[]>(
    () => [
      {
        // Supplier group: sorts by name, as the old Name column did.
        accessorKey: 'name',
        header: 'Supplier',
        enableHiding: false,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.name, strong: true },
              { label: 'Contact', value: orDash(row.original.contactPerson) },
              { label: 'Telephone', value: orDash(row.original.telephone) },
              { label: 'Email', value: orDash(row.original.email) },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge tone={row.original.isActive ? 'success' : 'neutral'}>
            {row.original.isActive ? 'Active' : 'Inactive'}
          </StatusBadge>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => (
          <PermissionGuard permissionKey={PermissionKeys.CanUpdateProcurementSuppliers}>
            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to={`/procurement/suppliers/edit/${row.original.id}`}>Edit</Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={updating}
                onClick={() => void toggle(row.original)}
              >
                {row.original.isActive ? 'Deactivate' : 'Activate'}
              </Button>
            </div>
          </PermissionGuard>
        ),
      },
    ],
    [toggle, updating],
  );

  const searching = table.search.trim() !== '';
  return (
    <ListPage
      title="Suppliers"
      description="Companies you buy from, with their contact details."
      actions={
        <PermissionGuard permissionKey={PermissionKeys.CanCreateProcurementSuppliers}>
          <Button asChild>
            <Link to="/procurement/suppliers/new">Create supplier</Link>
          </Button>
        </PermissionGuard>
      }
    >
      <ServerDataTable
        label="Suppliers"
        tableId="procurement-suppliers"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle={searching ? 'No suppliers match this search' : 'No suppliers yet'}
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search suppliers',
            }}
            active={searching}
            onReset={() => table.setSearch('')}
          />
        }
        {...serverListProps(table, result, 'Suppliers could not be loaded.')}
      />
    </ListPage>
  );
}

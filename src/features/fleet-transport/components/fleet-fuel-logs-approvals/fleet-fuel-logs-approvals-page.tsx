import { useMemo, useState } from 'react';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  type VxColumnDef,
  RowActionsCell,
} from '@/shared/datatable';
import { FilterBar, ListPage, ReasonDialog } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { FleetFuelLog } from '../../api/fleet-transport.api';
import { useFleetFuelLogApprovals } from '../../hooks/use-fleet-fuel-log-approvals';

const getRowId = (row: FleetFuelLog) => row.id;

/** Fuel log approvals (ERP list template). Approve directly; Reject asks for a reason in a dialog. */
export function FleetFuelLogsApprovalsPage() {
  const page = useFleetFuelLogApprovals();
  const [rejecting, setRejecting] = useState<FleetFuelLog | null>(null);
  const { busy, approve, table } = page;

  const columns = useMemo<VxColumnDef<FleetFuelLog>[]>(
    () => [
      { accessorKey: 'logNo', header: 'Log no.', enableHiding: false },
      {
        id: 'vehicle',
        header: 'Vehicle',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Plate', value: row.original.vehiclePlateNumber, strong: true },
              { label: 'Station', value: row.original.stationName },
              { label: 'Logged by', value: row.original.loggedByName },
            ]}
          />
        ),
      },
      {
        id: 'fuel',
        header: 'Fuel',
        cell: ({ row }) => (
          <StackedCell
            className="min-w-32"
            lines={[
              { label: 'Liters', value: row.original.liters.toLocaleString(), strong: true },
              { label: 'Cost', value: row.original.fuelCostPsw.toLocaleString() },
            ]}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => (
          <PermissionGuard permissionKey={PermissionKeys.CanApproveFleetFuelLog}>
            <RowActionsCell
              label="Fuel log actions"
              disabled={busy}
              primary={
                <Button size="sm" disabled={busy} onClick={() => void approve(row.original.id)}>
                  Approve
                </Button>
              }
              actions={[
                { label: 'Reject', destructive: true, onSelect: () => setRejecting(row.original) },
              ]}
            />
          </PermissionGuard>
        ),
      },
    ],
    [busy, approve],
  );
  const searching = table.search.trim() !== '';

  return (
    <ListPage
      title="Fuel log approvals"
      description="Submitted fuel logs waiting for approval."
      back={{ to: '/fleet-transport/fuel-logs', label: 'Fuel logs' }}
    >
      <ServerDataTable
        label="Fuel logs pending approval"
        tableId="fleet-fuel-log-approvals"
        columns={columns}
        getRowId={getRowId}
        emptyTitle={
          searching
            ? 'No pending fuel logs match this search'
            : 'No submitted fuel logs pending approval'
        }
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search pending fuel logs',
            }}
            active={searching}
            onReset={() => table.setSearch('')}
          />
        }
        {...serverListProps(table, page.result, 'Pending fuel logs could not be loaded.')}
      />
      <ReasonDialog
        open={rejecting !== null}
        onOpenChange={(open) => !open && setRejecting(null)}
        title={`Reject fuel log ${rejecting?.logNo ?? ''}`}
        description="A reason is required to reject."
        confirmLabel="Reject fuel log"
        pending={page.rejecting}
        onConfirm={(reason) =>
          rejecting ? page.reject(rejecting.id, reason) : Promise.resolve(true)
        }
      />
    </ListPage>
  );
}

import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  useListFleetFuelLogsQuery,
  useListFleetVehicleOptionsQuery,
  type FleetFuelLog,
} from '../../api/fleet-transport.api';
import { useFleetFilteredList } from '../../hooks/use-fleet-filtered-list';
import { FUEL_LOG_FILTER_OPTIONS } from '../../utils/fleet-labels';
import { useFleetFuelLogColumns } from './use-fleet-fuel-log-columns';

const getRowId = (row: FleetFuelLog) => row.id;

/** Fuel logs (ERP list template): server search, status and vehicle filters, paging. */
export function FleetFuelLogsListPage() {
  const list = useFleetFilteredList();
  const result = useListFleetFuelLogsQuery(list.table.request);
  const { data: vehicles = [] } = useListFleetVehicleOptionsQuery();
  const vehicleOptions = useMemo(
    () => vehicles.map((vehicle) => ({ value: vehicle.id, label: vehicle.plateNumber })),
    [vehicles],
  );
  const columns = useFleetFuelLogColumns();

  return (
    <ListPage
      title="Fuel logs"
      description="Fuel bought per vehicle, submitted for approval."
      actions={
        <>
          <PermissionGuard permissionKey={PermissionKeys.CanApproveFleetFuelLog}>
            <Button asChild variant="outline">
              <Link to="/fleet-transport/fuel-logs/approvals">Approvals</Link>
            </Button>
          </PermissionGuard>
          <PermissionGuard permissionKey={PermissionKeys.CanReadFleetFuelLogs}>
            <Button asChild variant="outline">
              <Link to="/fleet-transport/fuel-analytics">Analytics</Link>
            </Button>
          </PermissionGuard>
          <PermissionGuard permissionKey={PermissionKeys.CanCreateFleetFuelLog}>
            <Button asChild>
              <Link to="/fleet-transport/fuel-logs/new">Create fuel log</Link>
            </Button>
          </PermissionGuard>
        </>
      }
    >
      <ServerDataTable
        label="Fuel logs"
        tableId="fleet-fuel-logs"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle={list.filtered ? 'No fuel logs match these filters' : 'No fuel logs found'}
        toolbar={
          <FilterBar
            search={{
              value: list.table.search,
              onChange: list.table.setSearch,
              placeholder: 'Search log no/vehicle/station',
            }}
            active={list.filtered}
            onReset={list.reset}
          >
            <FilterSelect
              label="Status"
              allLabel="All status"
              value={list.status}
              onChange={list.setStatus}
              options={FUEL_LOG_FILTER_OPTIONS}
            />
            <FilterSelect
              label="Vehicle"
              allLabel="All vehicles"
              value={list.vehicleId}
              onChange={list.setVehicleId}
              options={vehicleOptions}
            />
          </FilterBar>
        }
        {...serverListProps(list.table, result, 'Fuel logs could not be loaded.')}
      />
    </ListPage>
  );
}

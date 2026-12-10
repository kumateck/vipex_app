import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  useListFleetTripsQuery,
  useListFleetVehicleOptionsQuery,
  type FleetTrip,
} from '../../api/fleet-transport.api';
import { useFleetFilteredList } from '../../hooks/use-fleet-filtered-list';
import { TRIP_FILTER_OPTIONS } from '../../utils/fleet-labels';
import { useFleetTripColumns } from './use-fleet-trip-columns';

const getRowId = (row: FleetTrip) => row.id;

/** Trips (ERP list template): server search, status and vehicle filters, paging. */
export function FleetTripsListPage() {
  const list = useFleetFilteredList();
  const result = useListFleetTripsQuery(list.table.request);
  const { data: vehicles = [] } = useListFleetVehicleOptionsQuery({ isActive: true });
  const vehicleOptions = useMemo(
    () => vehicles.map((vehicle) => ({ value: vehicle.id, label: vehicle.plateNumber })),
    [vehicles],
  );
  const columns = useFleetTripColumns();

  return (
    <ListPage
      title="Trips"
      description="Planned, running and closed vehicle trips."
      actions={
        <PermissionGuard permissionKey={PermissionKeys.CanCreateFleetTrip}>
          <Button asChild>
            <Link to="/fleet-transport/trips/new">Create trip</Link>
          </Button>
        </PermissionGuard>
      }
    >
      <ServerDataTable
        label="Trips"
        tableId="fleet-trips"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle={list.filtered ? 'No trips match these filters' : 'No trips found'}
        toolbar={
          <FilterBar
            search={{
              value: list.table.search,
              onChange: list.table.setSearch,
              placeholder: 'Search trip no / vehicle / driver',
            }}
            active={list.filtered}
            onReset={list.reset}
          >
            <FilterSelect
              label="Status"
              allLabel="All status"
              value={list.status}
              onChange={list.setStatus}
              options={TRIP_FILTER_OPTIONS}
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
        {...serverListProps(list.table, result, 'Trips could not be loaded.')}
      />
    </ListPage>
  );
}

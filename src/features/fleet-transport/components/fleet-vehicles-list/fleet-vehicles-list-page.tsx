import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { FilterBar, ListPage, SummaryStrip } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { FleetVehicle } from '../../api/fleet-transport.api';
import { useFleetVehiclesList } from '../../hooks/use-fleet-vehicles-list';
import { useFleetVehicleColumns } from './use-fleet-vehicle-columns';

const getRowId = (row: FleetVehicle) => row.id;

/** Vehicles (ERP list template): 30-day compliance alerts, server search and paging. */
export function FleetVehiclesListPage() {
  const list = useFleetVehiclesList();
  const { table, alerts } = list;
  const columns = useFleetVehicleColumns(list.isUpdating, list.toggleActive);
  const searching = table.search.trim() !== '';

  return (
    <ListPage
      title="Vehicles"
      description="Fleet vehicles, their documents and who drives them."
      actions={
        <PermissionGuard permissionKey={PermissionKeys.CanCreateFleetVehicle}>
          <Button asChild>
            <Link to="/fleet-transport/vehicles/new">Create vehicle</Link>
          </Button>
        </PermissionGuard>
      }
      aboveTable={
        <SummaryStrip
          items={[
            { label: 'Compliance alerts (30 days)', value: alerts?.total ?? 0 },
            { label: 'Expired', value: alerts?.expired ?? 0, tone: 'danger' },
            { label: 'Due soon', value: alerts?.dueSoon ?? 0, tone: 'warning' },
          ]}
        />
      }
    >
      <ServerDataTable
        label="Vehicles"
        tableId="fleet-vehicles"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle={searching ? 'No vehicles match this search' : 'No vehicles found'}
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search plate/model',
            }}
            active={searching}
            onReset={() => table.setSearch('')}
          />
        }
        {...serverListProps(table, list.result, 'Vehicles could not be loaded.')}
      />
    </ListPage>
  );
}

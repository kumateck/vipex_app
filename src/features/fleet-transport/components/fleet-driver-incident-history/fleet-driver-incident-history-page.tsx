import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import {
  useListFleetComplianceIncidentsQuery,
  type FleetComplianceIncident,
} from '../../api/fleet-transport.api';
import { useFleetDriverPicker } from '../../hooks/use-fleet-driver-picker';
import { DRIVER_INCIDENT_COLUMNS, FleetPicker } from '../fleet-shared';

const getRowId = (row: FleetComplianceIncident) => row.id;

/** Compliance incidents for one driver (latest 50, as before). */
export function FleetDriverIncidentHistoryPage() {
  const picker = useFleetDriverPicker();
  const { employeeId } = picker;
  const query = useListFleetComplianceIncidentsQuery(
    { pageSize: 50, filters: { employeeId } },
    { skip: !employeeId },
  );

  return (
    <ListPage
      title="Driver incident history"
      description="Violations and accidents recorded against a driver."
    >
      <ClientDataTable
        label="Driver incidents"
        tableId="fleet-driver-incidents"
        columns={DRIVER_INCIDENT_COLUMNS}
        getRowId={getRowId}
        rows={employeeId ? query.data?.data : undefined}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Incidents could not be loaded.' : null}
        onRetry={query.refetch}
        emptyTitle={
          employeeId ? 'No incidents found for this driver' : 'Select a driver to view incidents'
        }
        toolbar={
          <FilterBar>
            <FleetPicker
              label="Driver"
              placeholder="Select driver"
              value={employeeId}
              onChange={picker.setEmployeeId}
              options={picker.options}
            />
          </FilterBar>
        }
      />
    </ListPage>
  );
}

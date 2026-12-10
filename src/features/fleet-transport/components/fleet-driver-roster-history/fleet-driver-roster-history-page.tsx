import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import {
  useListFleetShiftRostersQuery,
  type FleetShiftRoster,
} from '../../api/fleet-transport.api';
import { useFleetDriverPicker } from '../../hooks/use-fleet-driver-picker';
import { DRIVER_ROSTER_COLUMNS, FleetPicker } from '../fleet-shared';

const getRowId = (row: FleetShiftRoster) => row.id;

/** Shift roster history for one driver (latest 50, as before). */
export function FleetDriverRosterHistoryPage() {
  const picker = useFleetDriverPicker();
  const { employeeId } = picker;
  const query = useListFleetShiftRostersQuery(
    { pageSize: 50, filters: { employeeId } },
    { skip: !employeeId },
  );

  return (
    <ListPage
      title="Driver shift roster history"
      description="Shifts a driver was rostered on, with vehicle and status."
    >
      <ClientDataTable
        label="Driver roster history"
        tableId="fleet-driver-rosters"
        columns={DRIVER_ROSTER_COLUMNS}
        getRowId={getRowId}
        rows={employeeId ? query.data?.data : undefined}
        loading={query.isLoading}
        refreshing={query.isFetching && !query.isLoading}
        error={query.error ? 'Roster history could not be loaded.' : null}
        onRetry={query.refetch}
        emptyTitle={
          employeeId ? 'No roster records found for this driver' : 'Select a driver to view rosters'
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

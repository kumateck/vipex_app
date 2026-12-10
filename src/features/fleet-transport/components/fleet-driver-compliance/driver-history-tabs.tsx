import { memo } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import type {
  FleetComplianceIncident,
  FleetDriverComplianceRecord,
  FleetShiftRoster,
} from '../../api/fleet-transport.api';
import type { useFleetDriverCompliance } from '../../hooks/use-fleet-driver-compliance';
import { DRIVER_INCIDENT_COLUMNS, DRIVER_ROSTER_COLUMNS, FleetPicker } from '../fleet-shared';
import { RECORD_COLUMNS } from './driver-compliance-columns';

type State = ReturnType<typeof useFleetDriverCompliance>;
const recordId = (row: FleetDriverComplianceRecord) => row.id;
const incidentId = (row: FleetComplianceIncident) => row.id;
const rosterId = (row: FleetShiftRoster) => row.id;

/** Compliance records, incidents and roster timeline for the selected driver. */
export const DriverHistoryTabs = memo(function DriverHistoryTabs({
  picker,
  records,
  incidents,
  rosters,
}: Pick<State, 'picker' | 'records' | 'incidents' | 'rosters'>) {
  const { employeeId } = picker;
  const none = (what: string) =>
    employeeId ? `No ${what} found for this driver` : `Select a driver to view ${what}`;

  return (
    <div className="space-y-3">
      <FilterBar>
        <FleetPicker
          label="Driver"
          placeholder="Select a driver"
          value={employeeId}
          onChange={picker.setEmployeeId}
          options={picker.options}
        />
      </FilterBar>
      <Tabs defaultValue="records">
        <TabsList>
          <TabsTrigger value="records">Compliance history</TabsTrigger>
          <TabsTrigger value="incidents">Incident history</TabsTrigger>
          <TabsTrigger value="rosters">Shift roster timeline</TabsTrigger>
        </TabsList>
        <TabsContent value="records">
          <ClientDataTable
            label="Driver compliance records"
            tableId="fleet-driver-compliance-records"
            columns={RECORD_COLUMNS}
            getRowId={recordId}
            rows={employeeId ? records.data : undefined}
            loading={records.isLoading}
            error={records.error ? 'Compliance records could not be loaded.' : null}
            onRetry={records.refetch}
            emptyTitle={none('compliance records')}
          />
        </TabsContent>
        <TabsContent value="incidents">
          <ClientDataTable
            label="Driver incidents"
            tableId="fleet-driver-compliance-incidents"
            columns={DRIVER_INCIDENT_COLUMNS}
            getRowId={incidentId}
            rows={employeeId ? incidents.data?.data : undefined}
            loading={incidents.isLoading}
            error={incidents.error ? 'Incidents could not be loaded.' : null}
            onRetry={incidents.refetch}
            emptyTitle={none('incidents')}
          />
        </TabsContent>
        <TabsContent value="rosters">
          <ClientDataTable
            label="Driver rosters"
            tableId="fleet-driver-compliance-rosters"
            columns={DRIVER_ROSTER_COLUMNS}
            getRowId={rosterId}
            rows={employeeId ? rosters.data?.data : undefined}
            loading={rosters.isLoading}
            error={rosters.error ? 'Rosters could not be loaded.' : null}
            onRetry={rosters.refetch}
            emptyTitle={none('roster records')}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
});

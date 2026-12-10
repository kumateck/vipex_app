import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, ListPage, SummaryStrip } from '@/shared/layout';
import type { FleetDriverComplianceAlert } from '../../api/fleet-transport.api';
import { useFleetDriverCompliance } from '../../hooks/use-fleet-driver-compliance';
import { FleetPicker, FleetTableHeading } from '../fleet-shared';
import { ALERT_COLUMNS } from './driver-compliance-columns';
import { DriverHistoryTabs } from './driver-history-tabs';

const alertId = (row: FleetDriverComplianceAlert) => row.id;
const HORIZON_OPTIONS = ['7', '14', '30', '60', '90', '180', '365'].map((value) => ({
  value,
  label: `${value} days`,
}));

/** Driver compliance alerts for a horizon, plus one driver's compliance, incident and roster history. */
export function FleetDriverCompliancePage() {
  const state = useFleetDriverCompliance();
  const { alerts, horizonDays, setHorizonDays } = state;
  const summary = alerts.data?.summary;

  return (
    <ListPage
      title="Driver compliance"
      description="Licences, training and medical checks that are expired or due soon, and each driver's history."
      actions={
        <>
          <Button asChild variant="outline">
            <Link to="/fleet-transport/drivers/training">Training records</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/fleet-transport/drivers/incidents/history">Incident history</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/fleet-transport/drivers/rosters/history">Roster history</Link>
          </Button>
          <Button asChild>
            <Link to="/fleet-transport/drivers/compliance/new">Add compliance record</Link>
          </Button>
        </>
      }
      aboveTable={
        <SummaryStrip
          items={[
            { label: `Alerts (${horizonDays} days)`, value: summary?.total ?? 0 },
            { label: 'Expired', value: summary?.expired ?? 0, tone: 'danger' },
            { label: 'Due soon', value: summary?.dueSoon ?? 0, tone: 'warning' },
          ]}
        />
      }
    >
      <ClientDataTable
        label="Driver compliance alerts"
        tableId="fleet-driver-compliance-alerts"
        columns={ALERT_COLUMNS}
        getRowId={alertId}
        rows={alerts.data?.data}
        loading={alerts.isLoading}
        refreshing={alerts.isFetching && !alerts.isLoading}
        error={alerts.error ? 'Compliance alerts could not be loaded.' : null}
        onRetry={alerts.refetch}
        emptyTitle="No driver compliance alerts"
        toolbar={
          <FilterBar>
            <FleetTableHeading title="Compliance alerts" />
            <FleetPicker
              label="Alert horizon"
              placeholder="Alert horizon"
              className="w-40"
              value={horizonDays}
              onChange={setHorizonDays}
              options={HORIZON_OPTIONS}
            />
          </FilterBar>
        }
      />
      <DriverHistoryTabs
        picker={state.picker}
        records={state.records}
        incidents={state.incidents}
        rosters={state.rosters}
      />
    </ListPage>
  );
}

import { Button } from '@/components/ui/button';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, ListPage, SectionTabs, SummaryStrip } from '@/shared/layout';
import { useFleetComplianceKpi } from '../../hooks/use-fleet-compliance-kpi';
import { FleetPicker } from '../fleet-shared';
import {
  ACK_MONTH_COLUMNS,
  INCIDENT_MONTH_COLUMNS,
  type AckMonth,
  type IncidentMonth,
} from './compliance-kpi-columns';

const WINDOW_OPTIONS = [30, 60, 90, 180, 365].map((value) => ({
  value: String(value),
  label: `${value} days`,
}));
const incidentId = (row: IncidentMonth) => row.month;
const ackId = (row: AckMonth) => row.month;

/** Compliance KPI trends: incidents and policy acknowledgments by month for a window. */
export function FleetComplianceKpiPage() {
  const { windowDays, setWindowDays, query, exportCsv, canExport } = useFleetComplianceKpi();
  const summary = query.data?.summary;
  const aging = query.data?.incidentAging;

  return (
    <ListPage
      title="Compliance KPI trends"
      description="Incident and policy acknowledgment trends for the selected window."
      error={query.error}
      onRetry={query.refetch}
      actions={
        <Button variant="outline" onClick={exportCsv} disabled={!canExport}>
          Export CSV
        </Button>
      }
      aboveTable={
        <div className="space-y-3">
          <FilterBar>
            <FleetPicker
              label="Window"
              placeholder="Window days"
              className="w-40"
              value={windowDays}
              onChange={setWindowDays}
              options={WINDOW_OPTIONS}
            />
          </FilterBar>
          <SummaryStrip
            items={[
              { label: 'Incidents in window', value: summary?.incidentsInWindow ?? 0 },
              { label: 'Open incidents', value: summary?.openIncidents ?? 0 },
              {
                label: 'Critical incidents',
                value: summary?.criticalIncidents ?? 0,
                tone: 'danger',
              },
              { label: 'Policy acks in window', value: summary?.policyAcksInWindow ?? 0 },
              { label: 'Pending policy acks', value: summary?.pendingPolicyAcks ?? 0 },
              { label: 'Revoked policy acks', value: summary?.revokedPolicyAcks ?? 0 },
            ]}
          />
          <SummaryStrip
            items={[
              { label: 'Incident age 0-2 days', value: aging?.d0to2 ?? 0 },
              { label: 'Incident age 3-7 days', value: aging?.d3to7 ?? 0 },
              { label: 'Incident age 8-14 days', value: aging?.d8to14 ?? 0 },
              { label: 'Incident age 15+ days', value: aging?.d15plus ?? 0, tone: 'warning' },
            ]}
          />
        </div>
      }
    >
      <SectionTabs
        label="Compliance trends"
        tabs={[
          {
            value: 'monthly-incident-trend',
            label: 'Monthly incident trend',
            content: (
              <ClientDataTable
                label="Monthly incident trend"
                tableId="fleet-compliance-kpi-incidents"
                columns={INCIDENT_MONTH_COLUMNS}
                getRowId={incidentId}
                rows={query.data?.monthlyIncidents}
                loading={query.isLoading}
                refreshing={query.isFetching && !query.isLoading}
                emptyTitle="No incident trend records in selected window"
              />
            ),
          },
          {
            value: 'monthly-policy-acknowledgment-trend',
            label: 'Monthly policy acknowledgment trend',
            content: (
              <ClientDataTable
                label="Monthly policy acknowledgment trend"
                tableId="fleet-compliance-kpi-acks"
                columns={ACK_MONTH_COLUMNS}
                getRowId={ackId}
                rows={query.data?.monthlyPolicyAcks}
                loading={query.isLoading}
                emptyTitle="No policy acknowledgment trend rows in selected window"
              />
            ),
          },
        ]}
      />
    </ListPage>
  );
}

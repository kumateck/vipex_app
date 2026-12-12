import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage, SectionTabs, SummaryStrip } from '@/shared/layout';
import type {
  FleetComplianceIncident,
  FleetPolicyAcknowledgment,
} from '../../api/fleet-transport.api';
import { useFleetComplianceOps } from '../../hooks/use-fleet-compliance-ops';
import { FleetTableHeading } from '../fleet-shared';
import { ACK_COLUMNS, incidentColumns } from './compliance-ops-columns';
import { ComplianceOpsJobs } from './compliance-ops-jobs';

const CASE_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'resolved', label: 'Resolved' },
];
const incidentId = (row: FleetComplianceIncident) => row.id;
const ackId = (row: FleetPolicyAcknowledgment) => row.id;

/** Compliance operations: queue counts, job hooks, incidents and policy acknowledgments. */
export function FleetComplianceOpsPage() {
  const ops = useFleetComplianceOps();
  const { incidents, acks, opsQueue, resolveIncident, reopenIncident, updatingIncident } = ops;
  const columns = useMemo(
    () =>
      incidentColumns({
        busy: updatingIncident,
        onResolve: resolveIncident,
        onReopen: reopenIncident,
      }),
    [updatingIncident, resolveIncident, reopenIncident],
  );
  const summary = opsQueue.data?.summary;
  const topItem = opsQueue.data?.queues.complianceAlerts[0]?.label;

  return (
    <ListPage
      title="Compliance operations"
      description="Incident cases, policy acknowledgments and the compliance automation hooks."
      error={opsQueue.error}
      onRetry={opsQueue.refetch}
      actions={
        <>
          <Button asChild variant="outline">
            <Link to="/fleet-transport/compliance/ops/policy-acks/new">Policy acknowledgment</Link>
          </Button>
          <Button asChild>
            <Link to="/fleet-transport/compliance/ops/incidents/new">Record incident</Link>
          </Button>
        </>
      }
      aboveTable={
        <div className="space-y-3">
          <SummaryStrip
            items={[
              { label: 'Immediate actions', value: summary?.needsImmediateAction ?? 0 },
              {
                label: 'Critical incidents',
                value: summary?.criticalOpenIncidents ?? 0,
                tone: 'danger',
              },
              { label: 'Expired compliance', value: summary?.complianceExpired ?? 0 },
              { label: 'Low-stock', value: summary?.lowStockCandidates ?? 0 },
              { label: 'Top compliance item', value: topItem ?? '-' },
            ]}
          />
          <ComplianceOpsJobs
            settings={ops.settings}
            runReack={ops.runReack}
            runningReack={ops.runningReack}
            runEscalation={ops.runEscalation}
            runningEscalation={ops.runningEscalation}
            runFullAutomation={ops.runFullAutomation}
            runningAutomation={ops.runningAutomation}
          />
        </div>
      }
    >
      <SectionTabs
        label="Compliance sections"
        tabs={[
          {
            value: 'incidents',
            label: 'Incidents',
            content: (
              <ClientDataTable
                label="Incidents"
                tableId="fleet-compliance-ops-incidents"
                columns={columns}
                getRowId={incidentId}
                rows={incidents.data?.data}
                loading={incidents.isLoading}
                refreshing={incidents.isFetching && !incidents.isLoading}
                error={incidents.error ? 'Incidents could not be loaded.' : null}
                onRetry={incidents.refetch}
                emptyTitle="No incidents recorded"
                toolbar={
                  <FilterBar>
                    <FleetTableHeading title="Incidents" />
                    <FilterSelect
                      label="Case status"
                      allLabel="All"
                      value={ops.caseStatus}
                      onChange={ops.setCaseStatus}
                      options={CASE_OPTIONS}
                    />
                  </FilterBar>
                }
              />
            ),
          },
          {
            value: 'policy-acknowledgments',
            label: 'Policy acknowledgments',
            content: (
              <ClientDataTable
                label="Policy acknowledgments"
                tableId="fleet-compliance-ops-acks"
                columns={ACK_COLUMNS}
                getRowId={ackId}
                rows={acks.data?.data}
                loading={acks.isLoading}
                error={acks.error ? 'Acknowledgments could not be loaded.' : null}
                onRetry={acks.refetch}
                emptyTitle="No acknowledgments yet"
              />
            ),
          },
        ]}
      />
    </ListPage>
  );
}

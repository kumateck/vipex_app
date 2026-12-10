import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, ListPage, SectionTabs, SummaryStrip } from '@/shared/layout';
import { useGetFleetExecutiveScorecardQuery } from '../../api/fleet-transport.api';
import {
  DRIVER_RISK_COLUMNS,
  KPI_COLUMNS,
  ROUTE_RISK_COLUMNS,
  type DriverRiskRow,
  type KpiRow,
  type RouteRiskRow,
} from './executive-scorecard-columns';

const kpiId = (row: KpiRow) => row.key;
const driverId = (row: DriverRiskRow) => row.driverEmployeeId;
const routeId = (row: RouteRiskRow) => row.routePlanId ?? 'unassigned';

/** Executive scorecard: KPIs against editable targets, top driver and route cost risks. */
export function FleetExecutiveScorecardPage() {
  const [targets, setTargets] = useState({
    onTimeTargetPct: '92',
    routeCoverageTargetPct: '95',
    checkOutCoverageTargetPct: '95',
    mttrTargetHours: '48',
  });
  const query = useGetFleetExecutiveScorecardQuery({
    onTimeTargetPct: Number(targets.onTimeTargetPct),
    routeCoverageTargetPct: Number(targets.routeCoverageTargetPct),
    checkOutCoverageTargetPct: Number(targets.checkOutCoverageTargetPct),
    mttrTargetHours: Number(targets.mttrTargetHours),
  });
  const data = query.data;
  const input = (key: keyof typeof targets, label: string, max: number, min = 0) => (
    <Input
      aria-label={label}
      placeholder={label}
      title={label}
      className="w-44"
      type="number"
      min={min}
      max={max}
      value={targets[key]}
      onChange={(event) => setTargets((current) => ({ ...current, [key]: event.target.value }))}
    />
  );

  return (
    <ListPage
      title="Fleet executive scorecard"
      description="Fleet KPIs against targets, with the drivers and routes that carry most risk."
      error={query.error}
      onRetry={query.refetch}
      aboveTable={
        <div className="space-y-3">
          <FilterBar>
            {input('onTimeTargetPct', 'On-time target %', 100)}
            {input('routeCoverageTargetPct', 'Route coverage target %', 100)}
            {input('checkOutCoverageTargetPct', 'Check-out coverage target %', 100)}
            {input('mttrTargetHours', 'MTTR target hours', 720, 1)}
          </FilterBar>
          <SummaryStrip
            items={[
              { label: 'Overall status', value: data?.summary.overallStatus ?? '-' },
              {
                label: 'Targets met',
                value: `${data?.summary.metTargets ?? 0}/${data?.summary.totalTargets ?? 0}`,
              },
            ]}
          />
        </div>
      }
    >
      <SectionTabs
        label="Scorecard sections"
        tabs={[
          {
            value: 'kpis-vs-targets',
            label: 'KPIs vs targets',
            content: (
              <ClientDataTable
                label="KPIs vs targets"
                tableId="fleet-scorecard-kpis"
                columns={KPI_COLUMNS}
                getRowId={kpiId}
                rows={data?.kpis}
                loading={query.isLoading}
                refreshing={query.isFetching && !query.isLoading}
                emptyTitle="No KPI records"
              />
            ),
          },
          {
            value: 'top-driver-risks',
            label: 'Top driver risks',
            content: (
              <ClientDataTable
                label="Top driver risks"
                tableId="fleet-scorecard-driver-risks"
                columns={DRIVER_RISK_COLUMNS}
                getRowId={driverId}
                rows={data?.topDriverRisks}
                loading={query.isLoading}
                emptyTitle="No driver risk rows"
              />
            ),
          },
          {
            value: 'top-route-cost-risks',
            label: 'Top route cost risks',
            content: (
              <ClientDataTable
                label="Top route cost risks"
                tableId="fleet-scorecard-route-risks"
                columns={ROUTE_RISK_COLUMNS}
                getRowId={routeId}
                rows={data?.topRouteCostRisks}
                loading={query.isLoading}
                emptyTitle="No route cost risk rows"
              />
            ),
          },
        ]}
      />
    </ListPage>
  );
}

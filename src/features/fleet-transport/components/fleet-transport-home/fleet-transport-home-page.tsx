import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable, StackedCell, tableDate, type VxColumnDef } from '@/shared/datatable';
import { ListPage, SectionTabs, StatusBadge } from '@/shared/layout';
import {
  useListFleetDriverComplianceAlertsQuery,
  useListFleetVehicleComplianceAlertsQuery,
  type FleetDriverComplianceAlert,
  type FleetVehicleComplianceAlert,
} from '../../api/fleet-transport.api';
import { ALERT_COLUMNS } from '../fleet-driver-compliance/driver-compliance-columns';
import { FleetTableHeading } from '../fleet-shared';
import { FLEET_HOME_LINKS } from './fleet-home-links';

const vehicleAlertId = (row: FleetVehicleComplianceAlert) => `${row.source}-${row.sourceRef}`;
const driverAlertId = (row: FleetDriverComplianceAlert) => row.id;

const VEHICLE_ALERT_COLUMNS: VxColumnDef<FleetVehicleComplianceAlert>[] = [
  {
    id: 'vehicle',
    accessorKey: 'plateNumber',
    header: 'Vehicle',
    enableHiding: false,
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Plate', value: row.original.plateNumber, strong: true },
          { label: 'Model', value: row.original.model },
        ]}
      />
    ),
  },
  { id: 'label', accessorKey: 'label', header: 'Requirement' },
  {
    id: 'due',
    accessorKey: 'dueAt',
    header: 'Due',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Date', value: tableDate(row.original.dueAt) },
          {
            label: 'Status',
            value:
              row.original.severity === 'expired' ? (
                <StatusBadge tone="danger">Expired</StatusBadge>
              ) : (
                <StatusBadge tone="warning">
                  Due in {Math.max(row.original.daysUntilDue, 0)} day(s)
                </StatusBadge>
              ),
          },
        ]}
      />
    ),
  },
];

const counts = (summary?: { total: number; expired: number; dueSoon: number }) =>
  `Total ${summary?.total ?? 0} · Expired ${summary?.expired ?? 0} · Due soon ${summary?.dueSoon ?? 0}`;

/** Fleet home: shortcuts by area and the next five vehicle and driver compliance alerts (30 days). */
export function FleetTransportHomePage() {
  const vehicleAlerts = useListFleetVehicleComplianceAlertsQuery({ horizonDays: 30, limit: 5 });
  const driverAlerts = useListFleetDriverComplianceAlertsQuery({ horizonDays: 30, limit: 5 });

  return (
    <ListPage
      title="Fleet & transport"
      description="Vehicles, trips, fuel, drivers, maintenance and dispatch."
      aboveTable={
        <div className="grid gap-3 lg:grid-cols-2">
          {FLEET_HOME_LINKS.map((group) => (
            <nav
              key={group.title}
              aria-label={group.title}
              className="border-surface-border bg-card space-y-2 rounded-lg border p-card"
            >
              <h2 className="text-sm font-semibold">{group.title}</h2>
              <div className="flex flex-wrap gap-2">
                {group.links.map(([to, label]) => (
                  <Button key={to} asChild size="sm" variant="outline">
                    <Link to={to}>{label}</Link>
                  </Button>
                ))}
              </div>
            </nav>
          ))}
        </div>
      }
    >
      <SectionTabs
        label="Compliance alerts"
        tabs={[
          {
            value: 'fleet-compliance-alerts-next-30-days',
            label: 'Fleet compliance alerts (next 30 days)',
            content: (
              <ClientDataTable
                label="Fleet compliance alerts (next 30 days)"
                toolbar={
                  <FleetTableHeading
                    title="Fleet compliance alerts (next 30 days)"
                    hint={counts(vehicleAlerts.data?.summary)}
                  />
                }
                tableId="fleet-home-vehicle-alerts"
                columns={VEHICLE_ALERT_COLUMNS}
                getRowId={vehicleAlertId}
                rows={vehicleAlerts.data?.data}
                loading={vehicleAlerts.isLoading}
                error={vehicleAlerts.error ? 'Fleet compliance alerts could not be loaded.' : null}
                onRetry={vehicleAlerts.refetch}
                emptyTitle="No compliance alerts"
              />
            ),
          },
          {
            value: 'driver-compliance-alerts-next-30-days',
            label: 'Driver compliance alerts (next 30 days)',
            content: (
              <ClientDataTable
                label="Driver compliance alerts (next 30 days)"
                toolbar={
                  <FleetTableHeading
                    title="Driver compliance alerts (next 30 days)"
                    hint={counts(driverAlerts.data?.summary)}
                  />
                }
                tableId="fleet-home-driver-alerts"
                columns={ALERT_COLUMNS}
                getRowId={driverAlertId}
                rows={driverAlerts.data?.data}
                loading={driverAlerts.isLoading}
                error={driverAlerts.error ? 'Driver compliance alerts could not be loaded.' : null}
                onRetry={driverAlerts.refetch}
                emptyTitle="No driver compliance alerts"
              />
            ),
          },
        ]}
      />
    </ListPage>
  );
}

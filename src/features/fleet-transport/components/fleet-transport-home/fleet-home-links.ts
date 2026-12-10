/** Fleet home shortcuts by area: [path, label]. Same destinations as before, grouped. */
export const FLEET_HOME_LINKS: ReadonlyArray<{
  title: string;
  links: ReadonlyArray<readonly [string, string]>;
}> = [
  {
    title: 'Vehicles, trips and fuel',
    links: [
      ['/fleet-transport/vehicles', 'Vehicles'],
      ['/fleet-transport/trips', 'Trips'],
      ['/fleet-transport/routes/plans', 'Route plans'],
      ['/fleet-transport/routes/plans/new', 'Create route plan'],
      ['/fleet-transport/fuel-logs', 'Fuel logs'],
      ['/fleet-transport/fuel-analytics', 'Fuel analytics'],
      ['/fleet-transport/fuel-analytics/fraud-signals', 'Fuel fraud signals'],
      ['/fleet-transport/fuel-logs/approvals', 'Fuel approvals'],
    ],
  },
  {
    title: 'Drivers and compliance',
    links: [
      ['/fleet-transport/drivers/compliance', 'Driver compliance'],
      ['/fleet-transport/drivers/compliance/new', 'Add driver compliance record'],
      ['/fleet-transport/drivers/training', 'Training records'],
      ['/fleet-transport/drivers/training/new', 'Add training record'],
      ['/fleet-transport/drivers/incidents/history', 'Driver incident history'],
      ['/fleet-transport/drivers/rosters/history', 'Driver roster history'],
      ['/fleet-transport/rosters', 'Shift rosters'],
      ['/fleet-transport/rosters/new', 'Create shift roster'],
      ['/fleet-transport/compliance', 'Compliance dashboard'],
      ['/fleet-transport/compliance/kpis', 'Compliance KPIs'],
      ['/fleet-transport/compliance/ops', 'Compliance ops'],
      ['/fleet-transport/compliance/escalation-policy', 'Compliance escalation policy'],
      ['/fleet-transport/compliance/ops/incidents/new', 'Record incident'],
      ['/fleet-transport/compliance/ops/policy-acks/new', 'Policy acknowledgment'],
    ],
  },
  {
    title: 'Maintenance',
    links: [
      ['/fleet-transport/maintenance', 'Maintenance'],
      ['/fleet-transport/maintenance/plans/new', 'Create preventive plan'],
      ['/fleet-transport/maintenance/work-orders/new', 'Create work order'],
      ['/fleet-transport/maintenance/work-orders', 'Work orders list'],
      ['/fleet-transport/maintenance/downtime', 'Downtime events'],
      ['/fleet-transport/maintenance/downtime/workflows', 'Downtime RCA workflows'],
      ['/fleet-transport/maintenance/parts/movements', 'Stock movement history'],
      ['/fleet-transport/maintenance/work-orders/part-movements', 'Work order part movements'],
      ['/fleet-transport/maintenance/reliability/trends', 'Reliability trends'],
      ['/fleet-transport/maintenance/kpis', 'Maintenance KPIs'],
      ['/fleet-transport/maintenance/procurement/traceability', 'Maintenance traceability'],
      ['/fleet-transport/maintenance/procurement/reorder', 'Run maintenance reorder'],
    ],
  },
  {
    title: 'Dispatch and decisions',
    links: [
      ['/fleet-transport/dispatch/board', 'Dispatch board'],
      ['/fleet-transport/dispatch/route-assignments', 'Route assignment'],
      ['/fleet-transport/dispatch/load-matching', 'Load matching'],
      ['/fleet-transport/dispatch/load-matching/new', 'Assign load'],
      ['/fleet-transport/dispatch/load-matching/audit', 'Load audit trail'],
      ['/fleet-transport/dispatch/check-in', 'Check-in operator'],
      ['/fleet-transport/dispatch/check-out', 'Check-out operator'],
      ['/fleet-transport/dispatch/live-status', 'Live status'],
      ['/fleet-transport/dispatch/ops-performance', 'Dispatch ops performance'],
      ['/fleet-transport/dispatch/exception-queue', 'Dispatch exception queue'],
      ['/fleet-transport/decision-support', 'Decision support'],
      ['/fleet-transport/decision-support/executive-scorecard', 'Executive scorecard'],
      ['/fleet-transport/decision-support/unit-economics', 'Unit economics'],
    ],
  },
];

import { PermissionKeys } from '@/shared/permissions/constants';
import type { Route } from '../types';

export const FLEET_TRANSPORT_ROUTES: Route = {
  title: 'Fleet Transport',
  menu: [
    {
      title: 'Fleet Transport',
      url: '/fleet-transport',
      icon: 'Truck',
      permissionKey: PermissionKeys.CanReadFleetTransport,
      items: [
        {
          title: 'Vehicles',
          url: '/fleet-transport/vehicles',
          permissionKey: PermissionKeys.CanReadFleetVehicles,
        },
        {
          title: 'Trips',
          url: '/fleet-transport/trips',
          permissionKey: PermissionKeys.CanReadFleetTripsPage,
        },
        {
          title: 'Route Plans',
          url: '/fleet-transport/routes/plans',
          permissionKey: PermissionKeys.CanReadFleetRoutePlans,
        },
        {
          title: 'Fuel Logs',
          url: '/fleet-transport/fuel-logs',
          permissionKey: PermissionKeys.CanReadFleetFuelLogs,
        },
        {
          title: 'Fuel Analytics',
          url: '/fleet-transport/fuel-analytics',
          permissionKey: PermissionKeys.CanReadFleetFuelAnalytics,
        },
        {
          title: 'Fuel Fraud Signals',
          url: '/fleet-transport/fuel-analytics/fraud-signals',
          permissionKey: PermissionKeys.CanReadFleetFuelFraudSignals,
        },
        {
          title: 'Fuel Approvals',
          url: '/fleet-transport/fuel-logs/approvals',
          permissionKey: PermissionKeys.CanReadFleetFuelApprovals,
        },
        {
          title: 'Driver Compliance',
          url: '/fleet-transport/drivers/compliance',
          permissionKey: PermissionKeys.CanReadFleetDriverComplianceRecords,
        },
        {
          title: 'Shift Rosters',
          url: '/fleet-transport/rosters',
          permissionKey: PermissionKeys.CanReadFleetRosters,
        },
        {
          title: 'Compliance Dashboard',
          url: '/fleet-transport/compliance',
          permissionKey: PermissionKeys.CanReadFleetComplianceDashboard,
        },
        {
          title: 'Compliance KPIs',
          url: '/fleet-transport/compliance/kpis',
          permissionKey: PermissionKeys.CanReadFleetComplianceKpis,
        },
        {
          title: 'Compliance Ops',
          url: '/fleet-transport/compliance/ops',
          permissionKey: PermissionKeys.CanReadFleetOpsQueue,
        },
        {
          title: 'Escalation Policy',
          url: '/fleet-transport/compliance/escalation-policy',
          permissionKey: PermissionKeys.CanReadFleetEscalationPolicy,
        },
        {
          title: 'Record Incident',
          url: '/fleet-transport/compliance/ops/incidents/new',
          permissionKey: PermissionKeys.CanCreateFleetComplianceIncident,
        },
        {
          title: 'Policy Ack',
          url: '/fleet-transport/compliance/ops/policy-acks/new',
          permissionKey: PermissionKeys.CanCreateFleetPolicyAcknowledgment,
        },
        {
          title: 'Maintenance',
          url: '/fleet-transport/maintenance',
          permissionKey: PermissionKeys.CanReadFleetMaintenanceDashboard,
        },
        {
          title: 'Downtime RCA Workflows',
          url: '/fleet-transport/maintenance/downtime/workflows',
          permissionKey: PermissionKeys.CanReadFleetDowntimeWorkflows,
        },
        {
          title: 'Work Order Part Movements',
          url: '/fleet-transport/maintenance/work-orders/part-movements',
          permissionKey: PermissionKeys.CanReadFleetWorkOrderPartMovements,
        },
        {
          title: 'Reliability Trends',
          url: '/fleet-transport/maintenance/reliability/trends',
          permissionKey: PermissionKeys.CanReadFleetReliabilityTrends,
        },
        {
          title: 'Maintenance KPIs',
          url: '/fleet-transport/maintenance/kpis',
          permissionKey: PermissionKeys.CanReadFleetMaintenanceKpis,
        },
        {
          title: 'Maintenance Traceability',
          url: '/fleet-transport/maintenance/procurement/traceability',
          permissionKey: PermissionKeys.CanReadFleetProcurementTraceability,
        },
        {
          title: 'Run Reorder Job',
          url: '/fleet-transport/maintenance/procurement/reorder',
          permissionKey: PermissionKeys.CanRunFleetProcurementReorder,
        },
        {
          title: 'Dispatch Board',
          url: '/fleet-transport/dispatch/board',
          permissionKey: PermissionKeys.CanReadFleetDispatchBoard,
        },
        {
          title: 'Route Assignment',
          url: '/fleet-transport/dispatch/route-assignments',
          permissionKey: PermissionKeys.CanReadFleetDispatchRouteQueue,
        },
        {
          title: 'Load Matching',
          url: '/fleet-transport/dispatch/load-matching',
          permissionKey: PermissionKeys.CanReadFleetDispatchLoadCandidates,
        },
        {
          title: 'Load Audit Trail',
          url: '/fleet-transport/dispatch/load-matching/audit',
          permissionKey: PermissionKeys.CanReadFleetTripLoads,
        },
        {
          title: 'Check-In Operator',
          url: '/fleet-transport/dispatch/check-in',
          permissionKey: PermissionKeys.CanCheckInFleetTrip,
        },
        {
          title: 'Check-Out Operator',
          url: '/fleet-transport/dispatch/check-out',
          permissionKey: PermissionKeys.CanCheckOutFleetTrip,
        },
        {
          title: 'Live Status',
          url: '/fleet-transport/dispatch/live-status',
          permissionKey: PermissionKeys.CanReadFleetDispatchBoard,
        },
        {
          title: 'Ops Performance',
          url: '/fleet-transport/dispatch/ops-performance',
          permissionKey: PermissionKeys.CanReadFleetDispatchPerformance,
        },
        {
          title: 'Exception Queue',
          url: '/fleet-transport/dispatch/exception-queue',
          permissionKey: PermissionKeys.CanReadFleetDispatchExceptions,
        },
        {
          title: 'Decision Support',
          url: '/fleet-transport/decision-support',
          permissionKey: PermissionKeys.CanReadFleetDecisionSupport,
        },
        {
          title: 'Executive Scorecard',
          url: '/fleet-transport/decision-support/executive-scorecard',
          permissionKey: PermissionKeys.CanReadFleetExecutiveScorecard,
        },
        {
          title: 'Unit Economics',
          url: '/fleet-transport/decision-support/unit-economics',
          permissionKey: PermissionKeys.CanReadFleetUnitEconomics,
        },
      ],
    },
  ],
};

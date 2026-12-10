import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useListBranchOptionsQuery } from '@/features/branches';
import { downloadCsv } from '@/features/dashboard/utils/export-csv';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { ALL } from '@/shared/layout';
import {
  useGetFleetComplianceDashboardQuery,
  useRunFleetComplianceAlertJobMutation,
  useRunFleetVehicleLifecycleAutomationJobMutation,
  type FleetComplianceDashboardStatus,
} from '../api/fleet-transport.api';

const HEADERS = [
  'Type',
  'Alert Type',
  'Label',
  'Status',
  'Severity',
  'Due At',
  'Days Until Due',
  'Branch',
  'Vehicle Plate',
  'Vehicle Model',
  'Employee Number',
  'Employee Name',
];

/** Compliance dashboard filters, data, CSV export and the two manual job hooks (same calls). */
export function useFleetComplianceDashboard() {
  const [branchId, setBranchId] = useState(ALL);
  const [status, setStatus] = useState<string>(ALL);
  const [horizonDays, setHorizonDays] = useState('60');
  const [limit, setLimit] = useState('200');
  const { data: branches = [] } = useListBranchOptionsQuery();
  const query = useGetFleetComplianceDashboardQuery({
    branchId: branchId === ALL ? undefined : branchId,
    status: status as FleetComplianceDashboardStatus | 'all',
    horizonDays: Number(horizonDays) || 60,
    limit: Number(limit) || 200,
  });
  const [runAlertJob, alertJob] = useRunFleetComplianceAlertJobMutation();
  const [runLifecycleJob, lifecycleJob] = useRunFleetVehicleLifecycleAutomationJobMutation();
  const rows = query.data?.data;

  const branchOptions = useMemo(
    () => branches.map((branch) => ({ value: branch.id, label: branch.name })),
    [branches],
  );

  const exportCsv = useCallback(() => {
    downloadCsv(
      `fleet-compliance-dashboard-${new Date().toISOString().slice(0, 10)}.csv`,
      HEADERS,
      (rows ?? []).map((row) => [
        row.kind,
        row.alertType,
        row.label,
        row.status,
        row.severity,
        row.dueAt,
        String(row.daysUntilDue),
        row.branchName ?? '',
        row.plateNumber ?? '',
        row.model ?? '',
        row.employeeNumber ?? '',
        row.employeeName ?? '',
      ]),
    );
  }, [rows]);

  const onRunAlertJob = async () => {
    try {
      const result = await runAlertJob({ horizonDays: Number(horizonDays) || 60 }).unwrap();
      toast.success(
        `Alert job done. Recipients ${result.recipients}, in-app ${result.inAppCreated}, email sent ${result.emailSent}, email failed ${result.emailFailed}.`,
      );
      await query.refetch();
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to run compliance alert job');
    }
  };

  const onRunLifecycleJob = async () => {
    try {
      const result = await runLifecycleJob({ limit: 200 }).unwrap();
      toast.success(
        `Lifecycle automation done. Scanned ${result.scanned}, moved maintenance ${result.movedToMaintenance}, moved retired ${result.movedToRetired}.`,
      );
      await query.refetch();
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to run lifecycle automation');
    }
  };

  return {
    filters: {
      branchId,
      setBranchId,
      status,
      setStatus,
      horizonDays,
      setHorizonDays,
      limit,
      setLimit,
    },
    branchOptions,
    query,
    exportCsv,
    canExport: (rows?.length ?? 0) > 0,
    onRunAlertJob,
    runningAlertJob: alertJob.isLoading,
    onRunLifecycleJob,
    runningLifecycleJob: lifecycleJob.isLoading,
  };
}

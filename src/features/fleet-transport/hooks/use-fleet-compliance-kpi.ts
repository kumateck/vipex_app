import { useCallback, useState } from 'react';
import { downloadCsv } from '@/features/dashboard/utils/export-csv';
import { useGetFleetComplianceKpiTrendsQuery } from '../api/fleet-transport.api';

const HEADERS = [
  'Month',
  'Total Incidents',
  'Open Incidents',
  'Critical Incidents',
  'Resolved <48h',
  'Open Rate %',
  'Critical Rate %',
  'Resolved <48h Rate %',
];

/** Compliance KPI trends for a window, with the monthly-incident CSV export as before. */
export function useFleetComplianceKpi() {
  const [windowDays, setWindowDays] = useState('180');
  const query = useGetFleetComplianceKpiTrendsQuery({ windowDays: Number(windowDays) || 180 });
  const incidents = query.data?.monthlyIncidents;

  const exportCsv = useCallback(() => {
    downloadCsv(
      `fleet-compliance-kpi-${new Date().toISOString().slice(0, 10)}.csv`,
      HEADERS,
      (incidents ?? []).map((row) => [
        row.month,
        row.total,
        row.open,
        row.critical,
        row.resolvedWithin48h,
        row.openRatePct,
        row.criticalRatePct,
        row.resolvedWithin48hPct,
      ]),
    );
  }, [incidents]);

  return { windowDays, setWindowDays, query, exportCsv, canExport: (incidents?.length ?? 0) > 0 };
}

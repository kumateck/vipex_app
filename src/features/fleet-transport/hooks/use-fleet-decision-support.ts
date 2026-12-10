import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useGetFleetDecisionSupportOverviewQuery,
  useRunFleetAnalyticsSnapshotJobMutation,
} from '../api/fleet-transport.api';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Decision support overview, anomaly brief window and the analytics snapshot job (same calls). */
export function useFleetDecisionSupport() {
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [thresholdPct, setThresholdPct] = useState('20');
  const [baselineKmPerLiter, setBaselineKmPerLiter] = useState('6');
  const threshold = thresholdPct.trim() ? Number(thresholdPct) : 20;
  const baseline = baselineKmPerLiter.trim() ? Number(baselineKmPerLiter) : 6;
  const query = useGetFleetDecisionSupportOverviewQuery({
    dateFrom: dateFrom?.toISOString(),
    dateTo: dateTo?.toISOString(),
    expectedOveruseThresholdPct: threshold,
    defaultExpectedKmPerLiter: baseline,
  });
  const [runSnapshot, { isLoading: runningSnapshot }] = useRunFleetAnalyticsSnapshotJobMutation();

  const onRunSnapshot = async () => {
    try {
      const result = await runSnapshot({
        windowDays: 180,
        horizonDays: 60,
        expectedOveruseThresholdPct: threshold,
        defaultExpectedKmPerLiter: baseline,
      }).unwrap();
      toast.success(
        `Snapshot created. Fraud flagged trips: ${result.fraud.flaggedTrips}, incidents in window: ${result.compliance.incidentsInWindow}.`,
      );
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Failed to run analytics snapshot');
    }
  };

  return {
    filters: {
      dateFrom,
      setDateFrom,
      dateTo,
      setDateTo,
      thresholdPct,
      setThresholdPct,
      baselineKmPerLiter,
      setBaselineKmPerLiter,
    },
    query,
    briefFrom: (dateFrom ?? new Date(Date.now() - 30 * DAY_MS)).toISOString(),
    briefTo: (dateTo ?? new Date()).toISOString(),
    onRunSnapshot,
    runningSnapshot,
  };
}

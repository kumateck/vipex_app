import { useCallback, useState } from 'react';
import { downloadCsv } from '@/features/dashboard/utils/export-csv';
import { useGetFleetUnitEconomicsQuery } from '../api/fleet-transport.api';

const HEADERS = ['Type', 'Name', 'Trips', 'Cost/KM', 'Cost/Trip', 'Cost/Parcel', 'Total Fuel Cost'];

/** Unit economics filters, data and the route/branch CSV export; same arguments as before. */
export function useFleetUnitEconomics() {
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [thresholdPct, setThresholdPct] = useState('20');
  const [baselineKmPerLiter, setBaselineKmPerLiter] = useState('6');
  const query = useGetFleetUnitEconomicsQuery({
    dateFrom: dateFrom?.toISOString(),
    dateTo: dateTo?.toISOString(),
    expectedOveruseThresholdPct: thresholdPct.trim() ? Number(thresholdPct) : 20,
    defaultExpectedKmPerLiter: baselineKmPerLiter.trim() ? Number(baselineKmPerLiter) : 6,
  });
  const data = query.data;

  const exportCsv = useCallback(() => {
    downloadCsv(`fleet-unit-economics-${new Date().toISOString().slice(0, 10)}.csv`, HEADERS, [
      ...(data?.profitabilityByRoute ?? []).map((row) => [
        'Route',
        row.routePlanName ?? 'Unassigned Route',
        row.trips,
        row.costPerKm,
        row.costPerTrip,
        row.costPerParcel,
        row.totalFuelCostPsw,
      ]),
      ...(data?.profitabilityByBranch ?? []).map((row) => [
        'Branch',
        row.branchName ?? 'Unassigned Branch',
        row.trips,
        row.costPerKm,
        row.costPerTrip,
        row.costPerParcel,
        row.totalFuelCostPsw,
      ]),
    ]);
  }, [data]);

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
    exportCsv,
    canExport:
      (data?.profitabilityByRoute.length ?? 0) > 0 || (data?.profitabilityByBranch.length ?? 0) > 0,
  };
}

import { useMemo, useState } from 'react';
import { ALL } from '@/shared/layout';
import {
  useGetFleetFuelAnalyticsQuery,
  useListFleetVehicleOptionsQuery,
} from '../api/fleet-transport.api';

/** Fuel analytics filters and data; same query arguments and defaults as before. */
export function useFleetFuelAnalytics() {
  const [vehicleId, setVehicleId] = useState(ALL);
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [thresholdPct, setThresholdPct] = useState('20');
  const [baselineKmPerLiter, setBaselineKmPerLiter] = useState('6');
  const [limit, setLimit] = useState('100');
  const { data: vehicles = [] } = useListFleetVehicleOptionsQuery();
  const query = useGetFleetFuelAnalyticsQuery({
    vehicleId: vehicleId === ALL ? undefined : vehicleId,
    dateFrom: dateFrom?.toISOString(),
    dateTo: dateTo?.toISOString(),
    expectedOveruseThresholdPct: thresholdPct.trim() ? Number(thresholdPct) : 20,
    defaultExpectedKmPerLiter: baselineKmPerLiter.trim() ? Number(baselineKmPerLiter) : 6,
    limit: Number(limit) || 100,
  });
  const vehicleOptions = useMemo(
    () => vehicles.map((vehicle) => ({ value: vehicle.id, label: vehicle.plateNumber })),
    [vehicles],
  );
  const reset = () => {
    setVehicleId(ALL);
    setDateFrom(undefined);
    setDateTo(undefined);
    setThresholdPct('20');
    setBaselineKmPerLiter('6');
    setLimit('100');
  };
  return {
    filters: {
      vehicleId,
      setVehicleId,
      dateFrom,
      setDateFrom,
      dateTo,
      setDateTo,
      thresholdPct,
      setThresholdPct,
      baselineKmPerLiter,
      setBaselineKmPerLiter,
      limit,
      setLimit,
    },
    active: vehicleId !== ALL || Boolean(dateFrom || dateTo),
    reset,
    vehicleOptions,
    query,
  };
}

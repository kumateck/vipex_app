import { useCallback, useMemo, useState } from 'react';
import { useListBranchOptionsQuery } from '@/features/branches';
import { downloadCsv } from '@/features/dashboard/utils/export-csv';
import { ALL } from '@/shared/layout';
import {
  useGetFleetFuelFraudSignalsQuery,
  useListFleetVehicleOptionsQuery,
} from '../api/fleet-transport.api';

const HEADERS = [
  'Trip No',
  'Vehicle',
  'Risk Level',
  'Rule Hits',
  'Variance %',
  'Cost/KM',
  'Effective Cost/KM Threshold',
  'High Variance',
  'High Cost/KM',
  'Rapid Refuel Pattern',
];
const yesNo = (value: boolean) => (value ? 'Yes' : 'No');

/** Fuel fraud signal filters, data and CSV export; same arguments and defaults as before. */
export function useFleetFuelFraudSignals() {
  const [branchId, setBranchId] = useState(ALL);
  const [vehicleId, setVehicleId] = useState(ALL);
  const [fuelType, setFuelType] = useState(ALL);
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [limit, setLimit] = useState('200');
  const [costThreshold, setCostThreshold] = useState('3');
  const [refuelHours, setRefuelHours] = useState('12');
  const { data: vehicles = [] } = useListFleetVehicleOptionsQuery();
  const { data: branches = [] } = useListBranchOptionsQuery();
  const query = useGetFleetFuelFraudSignalsQuery({
    branchId: branchId === ALL ? undefined : branchId,
    vehicleId: vehicleId === ALL ? undefined : vehicleId,
    fuelType: fuelType === ALL ? undefined : Number(fuelType),
    dateFrom: dateFrom?.toISOString(),
    dateTo: dateTo?.toISOString(),
    limit: Number(limit) || 200,
    highCostPerKmThreshold: costThreshold.trim() ? Number(costThreshold) : 3,
    rapidRefuelHours: refuelHours.trim() ? Number(refuelHours) : 12,
  });
  const rows = query.data?.data;

  const exportCsv = useCallback(() => {
    downloadCsv(
      `fleet-fuel-fraud-signals-${new Date().toISOString().slice(0, 10)}.csv`,
      HEADERS,
      (rows ?? []).map((row) => [
        row.tripNo,
        row.vehiclePlateNumber ?? row.vehicleId,
        row.riskLevel,
        row.ruleHits,
        row.variancePct,
        row.costPerKm ?? '',
        row.effectiveHighCostPerKmThreshold,
        yesNo(row.flags.highVariance),
        yesNo(row.flags.highCostPerKm),
        yesNo(row.flags.rapidRefuelPattern),
      ]),
    );
  }, [rows]);

  const options = useMemo(
    () => ({
      vehicles: vehicles.map((vehicle) => ({ value: vehicle.id, label: vehicle.plateNumber })),
      branches: branches.map((branch) => ({ value: branch.id, label: branch.name })),
    }),
    [vehicles, branches],
  );

  const reset = () => {
    setBranchId(ALL);
    setVehicleId(ALL);
    setFuelType(ALL);
    setDateFrom(undefined);
    setDateTo(undefined);
  };

  return {
    filters: {
      branchId,
      setBranchId,
      vehicleId,
      setVehicleId,
      fuelType,
      setFuelType,
      dateFrom,
      setDateFrom,
      dateTo,
      setDateTo,
      limit,
      setLimit,
      costThreshold,
      setCostThreshold,
      refuelHours,
      setRefuelHours,
    },
    active:
      branchId !== ALL || vehicleId !== ALL || fuelType !== ALL || Boolean(dateFrom || dateTo),
    reset,
    options,
    query,
    exportCsv,
    canExport: (rows?.length ?? 0) > 0,
  };
}

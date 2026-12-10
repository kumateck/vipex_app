import { useEffect, useMemo, useState } from 'react';
import { useListPayrollCyclesQuery } from '@/features/payroll';

export const ALL_CYCLES = '__all_cycles__';

/** Payroll cycle picker state: the first cycle is chosen once the list loads. */
export function usePayrollCycleChoice(canList: boolean) {
  const [cycleId, setCycleId] = useState<string>(ALL_CYCLES);
  const { data } = useListPayrollCyclesQuery({ pageSize: 100 }, { skip: !canList });
  const cycles = useMemo(() => data?.data ?? [], [data?.data]);
  const selectedId = cycleId === ALL_CYCLES ? null : cycleId;

  useEffect(() => {
    if (cycleId !== ALL_CYCLES) return;
    const firstCycle = cycles[0]?.id;
    if (firstCycle) setCycleId(firstCycle);
  }, [cycleId, cycles]);

  const label = selectedId
    ? (cycles.find((cycle) => cycle.id === selectedId)?.name ?? 'Selected payroll cycle')
    : 'Not selected';

  return { cycles, selectedId, setCycleId, label };
}

import { useCallback, useMemo, useState } from 'react';
import { useClientSearch } from '@/shared/datatable';
import {
  useApprovePayrollCycleMutation,
  useJournalizePayrollCycleMutation,
  useListPayrollCyclesQuery,
  useReopenPayrollCycleMutation,
  useReversePayrollCycleMutation,
  useRunPayrollCycleMutation,
  type PayrollCycle,
} from '../api/payroll.api';
import { CYCLE_ACTION_CONFIRM, type CycleAction } from '../utils/payroll-status';

const cycleText = (row: PayrollCycle) => `${row.name} ${row.payrollGroupName ?? ''}`;

/** Payroll cycles (same 100 as before), the selected cycle, and run/approve/post/reverse/reopen. */
export function usePayrollCycles() {
  const query = useListPayrollCyclesQuery({ pageSize: 100 });
  const cycles = query.data?.data ?? [];
  const search = useClientSearch(cycles, cycleText);
  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState<{
    action: CycleAction;
    cycle: PayrollCycle;
  } | null>(null);

  const [run, { isLoading: running }] = useRunPayrollCycleMutation();
  const [approve, { isLoading: approving }] = useApprovePayrollCycleMutation();
  const [journalize, { isLoading: journalizing }] = useJournalizePayrollCycleMutation();
  const [reverse, { isLoading: reversing }] = useReversePayrollCycleMutation();
  const [reopen, { isLoading: reopening }] = useReopenPayrollCycleMutation();

  // Same calls as before; errors go to the global error handler.
  const perform = useCallback(
    async (action: CycleAction, id: string) => {
      if (action === 'run') await run(id).unwrap();
      if (action === 'approve') await approve({ id }).unwrap();
      if (action === 'journalize') await journalize(id).unwrap();
      if (action === 'reverse') await reverse(id).unwrap();
      if (action === 'reopen') await reopen(id).unwrap();
      setSelectedCycleId(id);
    },
    [approve, journalize, reopen, reverse, run],
  );

  /** Asks first for actions with confirmation copy; runs the rest straight away. */
  const request = useCallback(
    (action: CycleAction, cycle: PayrollCycle) => {
      if (CYCLE_ACTION_CONFIRM[action]) setPendingConfirm({ action, cycle });
      else void perform(action, cycle.id);
    },
    [perform],
  );

  const confirm = useCallback(async () => {
    if (!pendingConfirm) return;
    const { action, cycle } = pendingConfirm;
    setPendingConfirm(null);
    await perform(action, cycle.id);
  }, [pendingConfirm, perform]);

  const busy = useMemo(
    () => ({
      run: running,
      approve: approving,
      journalize: journalizing,
      reverse: reversing,
      reopen: reopening,
    }),
    [approving, journalizing, reopening, reversing, running],
  );

  const selectedRunId = cycles.find((row) => row.id === selectedCycleId)?.latestRunId ?? null;

  return {
    query,
    cycles,
    search,
    selectedCycleId,
    setSelectedCycleId,
    selectedRunId,
    request,
    busy,
    pendingConfirm,
    cancelConfirm: () => setPendingConfirm(null),
    confirm,
  };
}

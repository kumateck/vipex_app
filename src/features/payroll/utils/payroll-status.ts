import type { StatusTone } from '@/shared/layout';

type Status = { label: string; tone: StatusTone };

/** Payroll cycle (period) status codes; unknown codes read as Draft, as before. */
export const CYCLE_STATUS: Record<number, Status> = {
  0: { label: 'Draft', tone: 'neutral' },
  1: { label: 'Open', tone: 'info' },
  2: { label: 'Processing', tone: 'warning' },
  3: { label: 'Approved', tone: 'success' },
  4: { label: 'Posted', tone: 'accent' },
};

/** Latest payroll run status codes; no run reads "Not run". */
export const RUN_STATUS: Record<number, Status> = {
  0: { label: 'Draft', tone: 'neutral' },
  1: { label: 'Processing', tone: 'warning' },
  2: { label: 'Completed', tone: 'info' },
  3: { label: 'Approved', tone: 'success' },
  4: { label: 'Posted', tone: 'accent' },
  5: { label: 'Failed', tone: 'danger' },
};

export function cycleStatus(status: number): Status {
  return CYCLE_STATUS[status] ?? CYCLE_STATUS[0]!;
}

export function runStatus(status?: number | null): Status {
  if (status === null || status === undefined) return { label: 'Not run', tone: 'neutral' };
  return RUN_STATUS[status] ?? RUN_STATUS[0]!;
}

export type CycleAction = 'run' | 'approve' | 'journalize' | 'reverse' | 'reopen';

/** Which actions a cycle allows: the same rules the buttons always used. */
export function cycleActionAllowed(
  action: CycleAction,
  cycle: { status: number; journalBatchId?: string | null },
): boolean {
  switch (action) {
    case 'run':
    case 'approve':
      return cycle.status < 3;
    case 'journalize':
      return cycle.status === 3;
    case 'reverse':
      return Boolean(cycle.journalBatchId);
    case 'reopen':
      return cycle.status !== 4;
  }
}

/** Confirmation copy for actions that approve, post or undo payroll. Run needs none. */
export const CYCLE_ACTION_CONFIRM: Partial<
  Record<CycleAction, { title: string; body: string; confirm: string; destructive?: boolean }>
> = {
  approve: {
    title: 'Approve this payroll?',
    body: 'Approved payroll can no longer be run again. Check the payslips first.',
    confirm: 'Approve payroll',
  },
  journalize: {
    title: 'Post payroll to the ledger?',
    body: 'This creates the payroll journal in accounting.',
    confirm: 'Post journal',
  },
  reverse: {
    title: 'Reverse the payroll journal?',
    body: 'This posts a reversing journal in accounting.',
    confirm: 'Reverse journal',
    destructive: true,
  },
  reopen: {
    title: 'Reopen this payroll cycle?',
    body: 'The cycle goes back to an editable state so it can be run again.',
    confirm: 'Reopen cycle',
    destructive: true,
  },
};

import type { StatusTone } from '@/shared/layout';

/** Leave request status codes from the API, with the labels the pages always used. */
export const LEAVE_STATUS: Record<number, { label: string; tone: StatusTone }> = {
  0: { label: 'Pending', tone: 'warning' },
  1: { label: 'Approved', tone: 'success' },
  2: { label: 'Rejected', tone: 'danger' },
  3: { label: 'Cancelled', tone: 'neutral' },
};

/** Unknown codes read as Pending, as before. */
export function leaveStatus(status: number) {
  return LEAVE_STATUS[status] ?? LEAVE_STATUS[0]!;
}

/** Manager step: approved with no supervisor means the system approved it. */
export function managerApproval(
  status: number,
  hasManager: boolean,
): { label: string; tone: StatusTone } {
  if (!hasManager && status === 1) return { label: 'Auto-approved', tone: 'info' };
  if (status === 1) return { label: 'Approved', tone: 'success' };
  if (status === 2) return { label: 'Rejected', tone: 'danger' };
  return { label: 'Pending', tone: 'warning' };
}

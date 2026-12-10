import { ApprovalStatus } from '@/db/schemas/enums';

export function formatMoneyPsw(amountPsw: number, currencyCode = 'GHS') {
  const amount = Number(amountPsw ?? 0) / 100;
  try {
    return new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: currencyCode || 'GHS',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    // Unknown currency codes (free text on compensation) fall back to the number and the code.
    return `${amount.toFixed(2)} ${currencyCode}`;
  }
}

export function formatMinutes(minutes: number) {
  const totalMinutes = Number(minutes ?? 0);
  const hours = Math.floor(totalMinutes / 60);
  return `${hours}h ${totalMinutes % 60}m`;
}

export function approvalStatusLabel(status: number, hasManager: boolean) {
  if (!hasManager && status === ApprovalStatus.APPROVED) return 'Auto-approved';
  if (status === ApprovalStatus.APPROVED) return 'Approved';
  if (status === ApprovalStatus.REJECTED) return 'Rejected';
  return 'Pending';
}

export function approvalStatusTone(status: number): 'success' | 'danger' | 'warning' {
  if (status === ApprovalStatus.APPROVED) return 'success';
  if (status === ApprovalStatus.REJECTED) return 'danger';
  return 'warning';
}

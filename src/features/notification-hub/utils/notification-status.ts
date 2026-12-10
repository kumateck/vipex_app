import type { StatusTone } from '@/shared/layout';

export function campaignStatusLabel(status: number) {
  if (status === 0) return 'Draft';
  if (status === 1) return 'Submitted';
  if (status === 2) return 'Approved';
  if (status === 3) return 'Rejected';
  if (status === 4) return 'Sent';
  return `Status ${status}`;
}

export const CHANNEL_OPTIONS = [
  { value: 'sms', label: 'SMS' },
  { value: 'email', label: 'Email' },
];

export const CAMPAIGN_STATUS_OPTIONS = [
  { value: '0', label: 'Draft' },
  { value: '1', label: 'Submitted' },
  { value: '2', label: 'Approved' },
  { value: '3', label: 'Rejected' },
  { value: '4', label: 'Sent' },
];

export const PROVIDER_CHANNEL_OPTIONS = [
  ...CHANNEL_OPTIONS,
  { value: 'momo', label: 'MoMo (Payments)' },
];

export const ACTIVE_STATUS_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

export function campaignStatusTone(status: number): StatusTone {
  if (status === 1) return 'info';
  if (status === 2) return 'accent';
  if (status === 3) return 'danger';
  if (status === 4) return 'success';
  return 'neutral';
}

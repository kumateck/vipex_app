import type { StatusTone } from '@/shared/layout';

export const TICKET_STATUSES = [
  'open',
  'in_progress',
  'pending_user',
  'resolved',
  'closed',
] as const;
export const TICKET_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

/** Statuses a ticket may move to from its current one (same rules as before). */
export const STATUS_TRANSITIONS: Record<string, string[]> = {
  open: ['in_progress', 'pending_user', 'resolved', 'closed'],
  in_progress: ['pending_user', 'resolved', 'closed'],
  pending_user: ['in_progress', 'resolved', 'closed'],
  resolved: ['in_progress', 'pending_user', 'closed'],
  closed: ['open'],
};

/** `pending_user` → `Pending User`. */
export function prettyValue(value: string) {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

const STATUS_TONES: Record<string, StatusTone> = {
  open: 'info',
  in_progress: 'warning',
  pending_user: 'accent',
  resolved: 'success',
  closed: 'neutral',
};

export function ticketStatusTone(status: string): StatusTone {
  return STATUS_TONES[status] ?? 'neutral';
}

export function formatFileSize(sizeBytes: number) {
  if (sizeBytes < 1024) return `${sizeBytes} B`;
  const kb = sizeBytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export const toOptions = (values: readonly string[]) =>
  values.map((value) => ({ value, label: prettyValue(value) }));

export const TICKET_CATEGORIES = [
  'general',
  'hardware',
  'software',
  'network',
  'account',
  'printer',
] as const;

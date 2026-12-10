import type { MessageReport } from '../types/moderation.types';

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function reportTime(iso: string | null) {
  if (!iso) return '';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : dateTime.format(date);
}

/** What the queue shows of the message: the snapshot taken when it was reported. */
export function reportedContent(report: Pick<MessageReport, 'messageBody' | 'messageType'>) {
  const body = report.messageBody?.trim();
  if (body) return body;
  return report.messageType === 'text' ? 'Empty message' : `A ${report.messageType} message`;
}

export function reportOutcome(status: string) {
  if (status === 'removed') return 'Message removed';
  if (status === 'dismissed') return 'Dismissed';
  return 'Open';
}

import type { ReportReason } from '../types/moderation.types';

export const REPORT_REASONS: ReadonlyArray<{
  value: ReportReason;
  label: string;
  description: string;
}> = [
  { value: 'spam', label: 'Spam', description: 'Unwanted promotion or repeated messages' },
  { value: 'harassment', label: 'Harassment', description: 'Insults, threats or bullying' },
  {
    value: 'inappropriate',
    label: 'Inappropriate',
    description: 'Offensive content or private customer data',
  },
  { value: 'other', label: 'Other', description: 'Tell the moderator what is wrong' },
];

export function reportReasonLabel(reason: string) {
  return REPORT_REASONS.find((item) => item.value === reason)?.label ?? reason;
}

/** Messages a participant may report: someone else's, not deleted, not a call or notice. */
export function canReportMessage(
  message: { senderUserId?: string | null; messageType?: string; deletedAt?: string | null },
  currentUserId: string,
) {
  return (
    Boolean(message.senderUserId) &&
    message.senderUserId !== currentUserId &&
    !message.deletedAt &&
    message.messageType !== 'call' &&
    message.messageType !== 'system'
  );
}

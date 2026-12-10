export type ReportReason = 'spam' | 'harassment' | 'inappropriate' | 'other';

export type MessageReport = {
  id: string;
  messageId: string;
  threadId: string;
  threadTitle: string | null;
  threadType: string;
  senderUserId: string | null;
  senderName: string | null;
  reporterUserId: string;
  reporterName: string | null;
  reason: ReportReason | string;
  note: string | null;
  messageType: string;
  messageBody: string | null;
  messageSentAt: string | null;
  status: 'open' | 'dismissed' | 'removed' | string;
  reviewedByName: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

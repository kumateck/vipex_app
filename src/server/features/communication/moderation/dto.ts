export const REPORT_REASONS = ['spam', 'harassment', 'inappropriate', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
export type ReportStatus = 'open' | 'dismissed' | 'removed';

export type ModerationActor = { companyId: string; userId: string };

export type MessageReportItem = {
  id: string;
  messageId: string;
  threadId: string;
  threadTitle: string | null;
  threadType: string;
  senderUserId: string | null;
  senderName: string | null;
  reporterUserId: string;
  reporterName: string | null;
  reason: string;
  note: string | null;
  messageType: string;
  messageBody: string | null;
  messageSentAt: string | null;
  status: string;
  reviewedByName: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

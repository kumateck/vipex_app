import { and, desc, eq, inArray } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '@/db/config';
import { commMessageReports, commMessages, commThreads, users } from '@/db/schemas';
import type { MessageReportItem, ReportReason, ReportStatus } from './dto';

const sender = alias(users, 'report_sender');
const reporter = alias(users, 'report_reporter');
const reviewer = alias(users, 'report_reviewer');

export async function createMessageReportRepo(input: {
  companyId: string;
  messageId: string;
  threadId: string;
  senderUserId: string | null;
  reporterUserId: string;
  reason: ReportReason;
  note: string | null;
  messageType: string;
  messageBody: string;
}) {
  const [row] = await db
    .insert(commMessageReports)
    .values(input)
    .onConflictDoNothing()
    .returning({ id: commMessageReports.id });
  return row ?? null;
}

/** Open reports, or reviewed ones newest first; at most 200 per page of the queue. */
export async function listMessageReportsRepo(input: {
  companyId: string;
  scope: 'open' | 'closed';
}): Promise<MessageReportItem[]> {
  const rows = await db
    .select({
      report: commMessageReports,
      threadTitle: commThreads.title,
      threadType: commThreads.threadType,
      senderName: sender.fullname,
      reporterName: reporter.fullname,
      reviewedByName: reviewer.fullname,
      messageSentAt: commMessages.createdAt,
    })
    .from(commMessageReports)
    .innerJoin(commThreads, eq(commThreads.id, commMessageReports.threadId))
    .innerJoin(commMessages, eq(commMessages.id, commMessageReports.messageId))
    .leftJoin(sender, eq(sender.id, commMessageReports.senderUserId))
    .leftJoin(reporter, eq(reporter.id, commMessageReports.reporterUserId))
    .leftJoin(reviewer, eq(reviewer.id, commMessageReports.reviewedByUserId))
    .where(
      and(
        eq(commMessageReports.companyId, input.companyId),
        input.scope === 'open'
          ? eq(commMessageReports.status, 'open')
          : inArray(commMessageReports.status, ['dismissed', 'removed']),
      ),
    )
    .orderBy(
      input.scope === 'open' ? commMessageReports.createdAt : desc(commMessageReports.reviewedAt),
    )
    .limit(200);
  return rows.map(({ report, ...joined }) => ({
    id: report.id,
    messageId: report.messageId,
    threadId: report.threadId,
    threadTitle: joined.threadTitle,
    threadType: joined.threadType,
    senderUserId: report.senderUserId,
    senderName: joined.senderName,
    reporterUserId: report.reporterUserId,
    reporterName: joined.reporterName,
    reason: report.reason,
    note: report.note,
    messageType: report.messageType,
    messageBody: report.messageBody,
    messageSentAt: joined.messageSentAt?.toISOString() ?? null,
    status: report.status,
    reviewedByName: joined.reviewedByName,
    reviewedAt: report.reviewedAt?.toISOString() ?? null,
    createdAt: report.createdAt.toISOString(),
  }));
}

export async function getOpenReportRepo(companyId: string, id: string) {
  const [row] = await db
    .select()
    .from(commMessageReports)
    .where(
      and(
        eq(commMessageReports.companyId, companyId),
        eq(commMessageReports.id, id),
        eq(commMessageReports.status, 'open'),
      ),
    )
    .limit(1);
  return row ?? null;
}

/** Closes one report (dismiss) or every open report on its message (remove). */
export async function closeReportsRepo(input: {
  companyId: string;
  status: Exclude<ReportStatus, 'open'>;
  reviewedByUserId: string;
  reportId?: string;
  messageId?: string;
}) {
  const rows = await db
    .update(commMessageReports)
    .set({ status: input.status, reviewedByUserId: input.reviewedByUserId, reviewedAt: new Date() })
    .where(
      and(
        eq(commMessageReports.companyId, input.companyId),
        eq(commMessageReports.status, 'open'),
        input.reportId ? eq(commMessageReports.id, input.reportId) : undefined,
        input.messageId ? eq(commMessageReports.messageId, input.messageId) : undefined,
      ),
    )
    .returning({ id: commMessageReports.id });
  return rows.length;
}

/** Removes a reported message for everyone, recording the moderator and the reason. */
export async function removeReportedMessageRepo(input: { messageId: string; userId: string }) {
  const now = new Date();
  await db
    .update(commMessages)
    .set({
      body: null,
      metadataJson: null,
      isDeleted: true,
      deletedBy: input.userId,
      deletedAt: now,
      deleteReason: 'Removed by a moderator after a report',
      updatedAt: now,
    })
    .where(and(eq(commMessages.id, input.messageId), eq(commMessages.isDeleted, false)));
}

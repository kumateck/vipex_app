import { BadRequest, Conflict, Forbidden, NotFound } from '@/server/utils/http-error';
import { isThreadParticipantAccessRepo } from '../access/repository';
import { getCommunicationMessageByIdRepo } from '../messages/repository';
import { emitCommunicationMessageUpdated } from '../messages/message-realtime';
import type { ModerationActor, ReportReason } from './dto';
import { noteRefusal, reportRefusal, reportSnapshot } from './report-rules';
import {
  closeReportsRepo,
  createMessageReportRepo,
  getOpenReportRepo,
  listMessageReportsRepo,
  removeReportedMessageRepo,
} from './repository';

/** A participant reports someone else's message into the moderation queue. */
export async function reportMessageSvc(
  input: ModerationActor & { messageId: string; reason: ReportReason; note?: string | null },
) {
  const message = await getCommunicationMessageByIdRepo({
    id: input.messageId,
    companyId: input.companyId,
  });
  if (!message) throw NotFound('Message not found');
  const isParticipant = await isThreadParticipantAccessRepo({
    companyId: input.companyId,
    userId: input.userId,
    threadId: message.threadId,
  });
  if (!isParticipant) throw Forbidden('You do not have access to this conversation');
  const refusal = reportRefusal(message, input.userId) ?? noteRefusal(input.reason, input.note);
  if (refusal) throw BadRequest(refusal);

  const created = await createMessageReportRepo({
    companyId: input.companyId,
    messageId: message.id,
    threadId: message.threadId,
    senderUserId: message.senderUserId,
    reporterUserId: input.userId,
    reason: input.reason,
    note: input.note?.trim() || null,
    messageType: message.messageType,
    messageBody: reportSnapshot(message),
  });
  if (!created) throw Conflict('You already reported this message');
  return { id: created.id };
}

export function listMessageReportsSvc(input: ModerationActor & { scope: 'open' | 'closed' }) {
  return listMessageReportsRepo(input);
}

async function requireOpenReport(actor: ModerationActor, id: string) {
  const report = await getOpenReportRepo(actor.companyId, id);
  if (!report) throw Conflict('This report was already reviewed');
  return report;
}

export async function dismissReportSvc(input: ModerationActor & { id: string }) {
  await requireOpenReport(input, input.id);
  await closeReportsRepo({
    companyId: input.companyId,
    status: 'dismissed',
    reviewedByUserId: input.userId,
    reportId: input.id,
  });
  return { ok: true };
}

/** Removes the message for everyone and closes every open report on it. */
export async function removeReportedMessageSvc(input: ModerationActor & { id: string }) {
  const report = await requireOpenReport(input, input.id);
  await removeReportedMessageRepo({ messageId: report.messageId, userId: input.userId });
  const closed = await closeReportsRepo({
    companyId: input.companyId,
    status: 'removed',
    reviewedByUserId: input.userId,
    messageId: report.messageId,
  });
  const message = await getCommunicationMessageByIdRepo({
    id: report.messageId,
    companyId: input.companyId,
  });
  if (message) emitCommunicationMessageUpdated(input.companyId, message);
  return { ok: true, closedReports: closed };
}

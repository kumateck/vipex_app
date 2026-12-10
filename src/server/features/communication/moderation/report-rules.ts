import type { ReportReason } from './dto';

type ReportableMessage = {
  senderUserId: string | null;
  messageType: string;
  deletedAt?: string | null;
};

/** Why a participant cannot report this message, or null when they can. */
export function reportRefusal(message: ReportableMessage, reporterUserId: string) {
  if (message.deletedAt) return 'This message was already deleted';
  if (message.senderUserId === reporterUserId) return 'You cannot report your own message';
  if (message.messageType === 'call' || message.messageType === 'system')
    return 'Call and system notices cannot be reported';
  return null;
}

/** A short note is required for "other", so the moderator knows what to look for. */
export function noteRefusal(reason: ReportReason, note: string | null | undefined) {
  if (reason === 'other' && !note?.trim()) return 'Add a short note for "Other"';
  return null;
}

/** The text moderators read: the body, or the attachment kind when there is no text. */
export function reportSnapshot(message: { body: string | null; messageType: string }) {
  const body = message.body?.trim();
  return body ? body.slice(0, 4000) : `[${message.messageType}]`;
}

import { BadRequest, Forbidden } from '@/server/utils/http-error';
import {
  isThreadParticipantAccessRepo,
  listThreadParticipantUserIdsAccessRepo,
} from '../access/repository';
import { emitCommunicationMessageCreated } from '../realtime';
import type {
  CommunicationMessagesFlaggedListInput,
  CommunicationMessagesForwardInput,
  CommunicationMessagesItem,
  CommunicationMessagesReadStateInput,
  CommunicationMessagesReadStateItem,
  CommunicationMessagesToggleFlagInput,
  CommunicationMessagesToggleReactionInput,
} from './dto';
import {
  getThreadTypeRepo,
  listFlaggedCommunicationMessagesRepo,
  listThreadReadPositionsRepo,
  mutateCommunicationMessageMetadataRepo,
} from './message-actions.repository';
import {
  MAX_FORWARD_TARGETS,
  applyThreadMessageFlag,
  applyMessageReaction,
  buildForwardedMetadata,
  forwardRejectionReason,
  uniqueForwardTargets,
} from './message-metadata';
import { emitCommunicationMessageUpdated } from './message-realtime';
import { createCommunicationMessagesRepo, getCommunicationMessageByIdRepo } from './repository';

async function assertParticipant(companyId: string, userId: string, threadId: string) {
  const isParticipant = await isThreadParticipantAccessRepo({ companyId, userId, threadId });
  if (!isParticipant) throw Forbidden('You do not have access to this thread');
}

/** Loads a live message the actor can see in their own thread. */
async function getAccessibleMessage(companyId: string, userId: string, id: string) {
  const message = await getCommunicationMessageByIdRepo({ id, companyId });
  if (!message || message.deletedAt) throw BadRequest('Message not found');
  await assertParticipant(companyId, userId, message.threadId);
  return message;
}

export async function toggleCommunicationMessageFlagSvc(
  input: CommunicationMessagesToggleFlagInput,
): Promise<CommunicationMessagesItem> {
  const message = await getAccessibleMessage(input.companyId, input.userId, input.id);
  const threadType = await getThreadTypeRepo({
    companyId: input.companyId,
    threadId: message.threadId,
  });
  const updated = await mutateCommunicationMessageMetadataRepo({
    id: input.id,
    companyId: input.companyId,
    mutate: (metadata) =>
      applyThreadMessageFlag(metadata, input.flag, input.userId, input.enabled, threadType),
  });
  emitCommunicationMessageUpdated(input.companyId, updated);
  return updated;
}

export async function toggleCommunicationMessageReactionSvc(
  input: CommunicationMessagesToggleReactionInput,
): Promise<CommunicationMessagesItem> {
  const emoji = input.emoji.trim();
  if (!emoji) throw BadRequest('Reaction emoji is required');
  await getAccessibleMessage(input.companyId, input.userId, input.id);
  const updated = await mutateCommunicationMessageMetadataRepo({
    id: input.id,
    companyId: input.companyId,
    mutate: (metadata) => applyMessageReaction(metadata, input.userId, emoji, input.enabled),
  });
  emitCommunicationMessageUpdated(input.companyId, updated);
  return updated;
}

export async function listFlaggedCommunicationMessagesSvc(
  input: CommunicationMessagesFlaggedListInput,
): Promise<CommunicationMessagesItem[]> {
  await assertParticipant(input.companyId, input.userId, input.threadId);
  const threadType = await getThreadTypeRepo(input);
  return listFlaggedCommunicationMessagesRepo({ ...input, threadType });
}

export async function listCommunicationThreadReadStateSvc(
  input: CommunicationMessagesReadStateInput,
): Promise<CommunicationMessagesReadStateItem[]> {
  await assertParticipant(input.companyId, input.userId, input.threadId);
  const participants = await listThreadParticipantUserIdsAccessRepo({
    companyId: input.companyId,
    threadId: input.threadId,
  });
  return listThreadReadPositionsRepo({
    threadId: input.threadId,
    userIds: participants.filter((userId) => userId !== input.userId),
  });
}

/**
 * Copies a message into other threads. The actor must be able to read the source and be a
 * current member of every target, so forwarding never widens who can chat with whom.
 */
export async function forwardCommunicationMessageSvc(
  input: CommunicationMessagesForwardInput,
): Promise<CommunicationMessagesItem[]> {
  const targets = uniqueForwardTargets(input.threadIds);
  if (!targets.length) throw BadRequest('Choose at least one conversation');
  if (targets.length > MAX_FORWARD_TARGETS) {
    throw BadRequest(`You can forward to at most ${MAX_FORWARD_TARGETS} conversations at once`);
  }
  const source = await getAccessibleMessage(input.companyId, input.userId, input.id);
  const rejection = forwardRejectionReason(source);
  if (rejection) throw BadRequest(rejection);
  for (const threadId of targets) {
    await assertParticipant(input.companyId, input.userId, threadId);
  }

  const metadataJson = buildForwardedMetadata(source);
  const forwarded: CommunicationMessagesItem[] = [];
  for (const threadId of targets) {
    const created = await createCommunicationMessagesRepo({
      companyId: input.companyId,
      userId: input.userId,
      threadId,
      body: source.body,
      messageType: source.messageType,
      metadataJson,
    });
    if (created.inserted) emitCommunicationMessageCreated(input.companyId, created.message);
    forwarded.push(created.message);
  }
  return forwarded;
}

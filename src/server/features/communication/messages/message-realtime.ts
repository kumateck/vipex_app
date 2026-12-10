import { listThreadParticipantUserIdsAccessRepo } from '../access/repository';
import { broadcastToUserIds } from '../realtime';
import type { CommunicationMessagesItem } from './dto';

/** Tells current thread members that a message changed (pin, star, reaction, edit, delete). */
export function emitCommunicationMessageUpdated(
  companyId: string,
  payload: CommunicationMessagesItem,
) {
  void (async () => {
    const audience = await listThreadParticipantUserIdsAccessRepo({
      companyId,
      threadId: payload.threadId,
    });
    broadcastToUserIds(companyId, audience, { type: 'communication.message.updated', payload });
  })().catch(() => undefined);
}

/** Tells the other thread members how far a member has read, for read ticks. */
export function emitCommunicationThreadRead(
  companyId: string,
  payload: { threadId: string; userId: string; lastReadMessageAt: string | null },
) {
  void (async () => {
    const audience = await listThreadParticipantUserIdsAccessRepo({
      companyId,
      threadId: payload.threadId,
    });
    broadcastToUserIds(
      companyId,
      audience.filter((userId) => userId !== payload.userId),
      { type: 'communication.thread.read', payload },
    );
  })().catch(() => undefined);
}

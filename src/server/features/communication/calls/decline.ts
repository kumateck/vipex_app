import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { commThreads } from '@/db/schemas';
import { BadRequest, Conflict, Forbidden, NotFound } from '@/server/utils/http-error';
import { isThreadParticipantAccessRepo } from '../access/repository';
import { emitCommunicationCallUpdated } from '../realtime';
import { declineCommunicationCallRepo, getCommunicationCallByIdRepo } from './repository';

/**
 * The callee declines a ringing direct offer. The call ends as cancelled with the decline
 * recorded, so history can say "Declined" instead of "Missed".
 */
export async function declineCommunicationCall(input: {
  companyId: string;
  userId: string;
  id: string;
}) {
  const call = await getCommunicationCallByIdRepo(input);
  if (!call || !call.threadId || call.channelId) throw NotFound('Direct call not found');
  if (
    call.initiatorUserId === input.userId ||
    !(await isThreadParticipantAccessRepo({
      companyId: input.companyId,
      userId: input.userId,
      threadId: call.threadId,
    }))
  )
    throw Forbidden('You cannot decline this call');

  const [thread] = await db
    .select({ type: commThreads.threadType })
    .from(commThreads)
    .where(eq(commThreads.id, call.threadId));
  if (thread?.type !== 'direct') throw BadRequest('Group calls cannot be declined for everyone');

  const updated = await declineCommunicationCallRepo(input);
  if (!updated) throw Conflict('This call is no longer ringing');
  emitCommunicationCallUpdated(input.companyId, updated);
  return updated;
}

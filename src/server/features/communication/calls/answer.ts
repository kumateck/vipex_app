import { and, eq, isNull, or } from 'drizzle-orm';
import { db } from '@/db/config';
import { commCallSessions, commThreads } from '@/db/schemas';
import { BadRequest, Conflict, Forbidden, NotFound } from '@/server/utils/http-error';
import { isThreadParticipantAccessRepo } from '../access/repository';
import { emitCommunicationCallUpdated } from '../realtime';
import { getCommunicationCallByIdRepo } from './repository';
import { isExpiredCallOffer } from './status';

export async function answerCommunicationCall(input: {
  companyId: string;
  userId: string;
  id: string;
  key: string;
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
    throw Forbidden('You cannot answer this call');

  const [thread] = await db
    .select({ type: commThreads.threadType })
    .from(commThreads)
    .where(eq(commThreads.id, call.threadId));
  if (thread?.type !== 'direct') throw BadRequest('Group calls can be joined from the room');
  if (call.status !== 'ringing' || isExpiredCallOffer(call))
    throw Conflict('This call is no longer ringing');

  const now = new Date();
  const [updated] = await db
    .update(commCallSessions)
    .set({ answeredAt: now, answerKey: input.key, answeredByUserId: input.userId })
    .where(
      and(
        eq(commCallSessions.id, input.id),
        eq(commCallSessions.companyId, input.companyId),
        eq(commCallSessions.status, 'ringing'),
        or(
          isNull(commCallSessions.answerKey),
          and(
            eq(commCallSessions.answerKey, input.key),
            eq(commCallSessions.answeredByUserId, input.userId),
          ),
        ),
      ),
    )
    .returning({ id: commCallSessions.id });
  if (!updated) throw Conflict('This call has already been answered');
  const result = await getCommunicationCallByIdRepo(input);
  if (!result) throw NotFound('Call session not found');
  emitCommunicationCallUpdated(input.companyId, result);
  return result;
}

export async function assertAnswerDevice(input: {
  companyId: string;
  userId: string;
  id: string;
  answerKey?: string;
}) {
  const [claim] = await db
    .select({
      userId: commCallSessions.answeredByUserId,
      key: commCallSessions.answerKey,
    })
    .from(commCallSessions)
    .where(and(eq(commCallSessions.companyId, input.companyId), eq(commCallSessions.id, input.id)));
  if (claim?.userId === input.userId && claim.key !== input.answerKey) {
    throw Conflict('You answered this call on another device');
  }
}

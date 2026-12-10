import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/db/config';
import { branches, commThreadParticipants, commThreads, locations, users } from '@/db/schemas';
import { Forbidden, NotFound } from '@/server/utils/http-error';
import type { GroupThreadActor } from './group-thread-scope';

export type GroupThreadTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function activeGroupMember(threadId: string, userId?: string) {
  return and(
    eq(commThreadParticipants.threadId, threadId),
    eq(commThreadParticipants.isDeleted, false),
    isNull(commThreadParticipants.leftAt),
    userId ? eq(commThreadParticipants.userId, userId) : undefined,
  );
}

export async function getGroupContext(
  actor: GroupThreadActor,
  threadId: string,
  tx?: GroupThreadTransaction,
) {
  const client = tx ?? db;
  const query = client
    .select()
    .from(commThreads)
    .where(
      and(
        eq(commThreads.id, threadId),
        eq(commThreads.companyId, actor.companyId),
        eq(commThreads.threadType, 'group'),
        eq(commThreads.isDeleted, false),
      ),
    );
  const [group] = tx ? await query.for('update') : await query;
  if (!group) throw NotFound('Group conversation not found');

  const [membership] = await client
    .select({ role: commThreadParticipants.roleInThread })
    .from(commThreadParticipants)
    .where(activeGroupMember(threadId, actor.userId));
  if (!membership) throw Forbidden('You are no longer a member of this group');
  return { group, role: membership.role };
}

export async function listGroupThreadMembers(companyId: string, threadId: string) {
  return db
    .select({
      id: users.id,
      name: users.fullname,
      role: commThreadParticipants.roleInThread,
      branchName: branches.name,
      locationName: locations.name,
    })
    .from(commThreadParticipants)
    .innerJoin(users, eq(users.id, commThreadParticipants.userId))
    .innerJoin(branches, eq(branches.id, users.branchId))
    .leftJoin(locations, eq(locations.id, users.locationId))
    .where(and(activeGroupMember(threadId), eq(users.companyId, companyId)))
    .orderBy(users.fullname, users.id);
}

export async function addGroupThreadMembers(
  tx: GroupThreadTransaction,
  threadId: string,
  userIds: string[],
) {
  const now = new Date();
  return tx
    .insert(commThreadParticipants)
    .values(userIds.map((userId) => ({ threadId, userId, roleInThread: 'member' })))
    .onConflictDoUpdate({
      target: [commThreadParticipants.threadId, commThreadParticipants.userId],
      set: {
        roleInThread: 'member',
        joinedAt: now,
        leftAt: null,
        isDeleted: false,
        updatedAt: now,
      },
      setWhere: eq(commThreadParticipants.isDeleted, true),
    })
    .returning({ userId: commThreadParticipants.userId });
}

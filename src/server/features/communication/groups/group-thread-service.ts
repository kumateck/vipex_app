import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { commThreadParticipants, commThreads } from '@/db/schemas';
import { BadRequest, Forbidden, NotFound } from '@/server/utils/http-error';
import { recordAuditLog } from '../../audit/logger';
import { emitCommunicationThreadCreated, emitCommunicationGroupMemberRemoved } from '../realtime';
import {
  activeGroupMember,
  addGroupThreadMembers,
  getGroupContext,
  listGroupThreadMembers,
} from './group-thread-repository';
import {
  canInviteToGroup,
  listActiveScopes,
  resolveGroupActorScope,
  type GroupThreadActor,
} from './group-thread-scope';

type GroupDetails = { name: string; description?: string | null; photo?: string | null };
type GroupAction =
  | { type: 'details'; details: GroupDetails }
  | { type: 'add'; userIds: string[] }
  | { type: 'role'; userId: string; admin: boolean }
  | { type: 'remove'; userId: string };

export async function getGroupThread(actor: GroupThreadActor, threadId: string) {
  const { group, role } = await getGroupContext(actor, threadId);
  const members = await listGroupThreadMembers(actor.companyId, threadId);
  return {
    id: group.id,
    name: group.title,
    description: group.groupDescription,
    photo: group.groupPhoto,
    branchId: group.branchId,
    locationId: group.locationId,
    createdAt: group.createdAt.toISOString(),
    members,
    role,
  };
}

export async function listGroupInvitees(actor: GroupThreadActor, threadId?: string) {
  const [scope, people, context] = await Promise.all([
    resolveGroupActorScope(actor),
    listActiveScopes(actor.companyId),
    threadId ? getGroupContext(actor, threadId) : null,
  ]);
  if (context && context.role !== 'owner' && context.role !== 'admin') {
    throw Forbidden('Only group owners and admins can invite colleagues');
  }
  const existing = new Set(
    threadId
      ? (await listGroupThreadMembers(actor.companyId, threadId)).map((member) => member.id)
      : [],
  );
  const group = context?.group ?? { branchId: null, locationId: null };
  return people.filter(
    (person) => !existing.has(person.userId) && canInviteToGroup(scope, person, group),
  );
}

export async function changeGroupThread(
  actor: GroupThreadActor,
  threadId: string,
  action: GroupAction,
) {
  const inviteData =
    action.type === 'add'
      ? await Promise.all([
          resolveGroupActorScope(actor),
          listActiveScopes(actor.companyId, [...new Set(action.userIds)]),
        ])
      : null;
  const changed = await db.transaction(async (tx) => {
    const { group, role } = await getGroupContext(actor, threadId, tx);
    if (role !== 'owner' && role !== 'admin') {
      throw Forbidden('Only group owners and admins can manage the group');
    }

    if (action.type === 'details') {
      const title = action.details.name.trim();
      if (!title) throw BadRequest('Group name is required');
      await tx
        .update(commThreads)
        .set({
          title,
          groupDescription: action.details.description?.trim() || null,
          groupPhoto: action.details.photo,
          updatedAt: new Date(),
        })
        .where(eq(commThreads.id, threadId));
      return true;
    }
    if (action.type === 'add') {
      if (!inviteData) throw BadRequest('Select colleagues to add');
      const [scope, people] = inviteData;
      if (
        people.length !== new Set(action.userIds).size ||
        people.some((person) => !canInviteToGroup(scope, person, group))
      ) {
        throw Forbidden('Every new member must be within your group invitation scope');
      }
      return (
        (
          await addGroupThreadMembers(
            tx,
            threadId,
            people.map(({ userId }) => userId),
          )
        ).length > 0
      );
    }

    const memberFilter = activeGroupMember(threadId, action.userId);
    const [member] = await tx
      .select({ role: commThreadParticipants.roleInThread })
      .from(commThreadParticipants)
      .where(memberFilter);
    if (!member) throw NotFound('Group member not found');
    if (member.role === 'owner') throw Forbidden('The group owner cannot be removed or demoted');
    if (action.type === 'role' && role !== 'owner') {
      throw Forbidden('Only the group owner can change admin roles');
    }
    if (action.type === 'remove' && role !== 'owner' && member.role === 'admin') {
      throw Forbidden('Only the group owner can remove another admin');
    }
    const now = new Date();
    await tx
      .update(commThreadParticipants)
      .set(
        action.type === 'role'
          ? { roleInThread: action.admin ? 'admin' : 'member', updatedAt: now }
          : { roleInThread: 'member', isDeleted: true, leftAt: now, updatedAt: now },
      )
      .where(memberFilter);
    return true;
  });

  if (changed) {
    emitCommunicationThreadCreated({
      companyId: actor.companyId,
      id: threadId,
      threadType: 'group',
      userId: actor.userId,
    });
    if (action.type === 'remove') {
      emitCommunicationGroupMemberRemoved(actor.companyId, threadId, action.userId);
    }
    await recordAuditLog({
      companyId: actor.companyId,
      actorUserId: actor.userId,
      entityType: 'communication-group',
      entityId: threadId,
      action: `GROUP_${action.type.toUpperCase()}`,
      message: 'Chat group updated',
      metadata: action.type === 'details' ? undefined : action,
    });
  }
  return getGroupThread(actor, threadId);
}

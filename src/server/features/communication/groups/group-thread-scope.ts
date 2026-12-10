import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db/config';
import { branches, locations, users } from '@/db/schemas';
import { BranchType, UserStatus } from '@/db/schemas/enums';
import { Forbidden } from '@/server/utils/http-error';
import { canDirectChatByScope, type UserScopeRow } from '../engagement-requests/repository.helpers';

export type GroupThreadActor = {
  companyId: string;
  userId: string;
  branchId?: string | null;
  locationId?: string | null;
  branchType?: number | null;
};

export async function resolveGroupActorScope(actor: GroupThreadActor): Promise<UserScopeRow> {
  const [person] = await listActiveScopes(actor.companyId, [actor.userId]);
  if (!person) throw Forbidden('Your account cannot manage groups');
  if (!actor.branchId || actor.branchType == null) return person;
  return {
    userId: person.userId,
    branchId: actor.branchId,
    branchType: actor.branchType,
    locationId: actor.locationId ?? null,
  };
}

export async function listActiveScopes(companyId: string, userIds?: string[]) {
  if (userIds && !userIds.length) return [];
  return db
    .select({
      userId: users.id,
      name: users.fullname,
      branchId: users.branchId,
      branchType: branches.type,
      branchName: branches.name,
      locationId: users.locationId,
      locationName: locations.name,
    })
    .from(users)
    .innerJoin(branches, eq(branches.id, users.branchId))
    .leftJoin(locations, eq(locations.id, users.locationId))
    .where(
      and(
        eq(users.companyId, companyId),
        eq(branches.companyId, companyId),
        eq(users.status, UserStatus.ACTIVE),
        userIds ? inArray(users.id, userIds) : undefined,
      ),
    )
    .orderBy(users.fullname, users.id);
}

export function groupScopeFromActor(actor: UserScopeRow) {
  return actor.branchType === BranchType.HEADOFFICE
    ? { branchId: null, locationId: null }
    : { branchId: actor.branchId, locationId: actor.locationId };
}

export function canInviteToGroup(
  actor: UserScopeRow,
  target: UserScopeRow,
  group: { branchId: string | null; locationId: string | null },
) {
  return (
    actor.userId !== target.userId &&
    (!group.branchId || group.branchId === target.branchId) &&
    (!group.locationId || group.locationId === target.locationId) &&
    canDirectChatByScope({ requester: actor, target })
  );
}

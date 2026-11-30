import { and, eq, isNull, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { cashierSessions, users } from '@/db/schemas';
import { Conflict, Forbidden, NotFound } from '@/server/utils/http-error';
import type { AuthUser } from '@/server/plugins/auth';
import type {
  ReceiverDelegationMode,
  ReceiverDelegationOverview,
  ReceiverHandoverDelegation,
} from '@/shared/shipments/receiver-cashier-delegation';
import type { DbExecutor } from '../../shipments/parcel-repositories/parcel-repository.types';
import { assertActiveSessionSvc } from '../service';
import {
  activeDelegation,
  assignment,
  eligibleReceiverDelegates,
  getReceiverDelegationWork,
  receiverCashier,
  receiverDelegateQuery,
} from './repository';

function userScope(user: AuthUser) {
  if (!user.companyId || !user.branchId) throw Forbidden('Company and branch are required');
  return { companyId: user.companyId, branchId: user.branchId, actorId: user.sub };
}

async function getCashierScope(user: AuthUser) {
  const scope = userScope(user);
  const [cashier] = await db
    .select({ locationId: users.locationId })
    .from(users)
    .where(
      and(
        eq(users.id, scope.actorId),
        eq(users.companyId, scope.companyId),
        eq(users.branchId, scope.branchId),
        receiverCashier(users),
      ),
    )
    .limit(1);
  if (!cashier) throw Forbidden('Only active receiver cashiers can use receiver delegation');
  return { ...scope, ...cashier };
}

export async function getReceiverDelegationOverview(
  user: AuthUser,
): Promise<ReceiverDelegationOverview> {
  const { companyId, branchId, actorId, locationId } = await getCashierScope(user);
  const [[session], eligible, assigned, workingFor, work] = await Promise.all([
    db
      .select({ id: cashierSessions.id })
      .from(cashierSessions)
      .where(
        and(
          eq(cashierSessions.cashierId, actorId),
          eq(cashierSessions.branchId, branchId),
          eq(cashierSessions.status, 'ACTIVE'),
        ),
      )
      .limit(1),
    eligibleReceiverDelegates(companyId, branchId, locationId),
    receiverDelegateQuery().where(
      and(
        eq(cashierSessions.cashierId, actorId),
        eq(cashierSessions.branchId, branchId),
        activeDelegation,
      ),
    ),
    receiverDelegateQuery().where(
      and(
        eq(assignment.delegateId, actorId),
        eq(cashierSessions.branchId, branchId),
        activeDelegation,
      ),
    ),
    getReceiverDelegationWork(companyId, branchId, actorId),
  ]);
  return {
    sessionId: session?.id ?? null,
    eligible: eligible.filter(({ id }) => id !== actorId),
    assigned: assigned.map(({ id, delegateName, mode }) => ({ id, delegateName, mode })),
    workingFor: workingFor.map(({ id, ownerName, mode }) => ({ id, ownerName, mode })),
    work,
  };
}

export async function assignReceiverDelegation(
  user: AuthUser,
  delegateId: string,
  mode: ReceiverDelegationMode,
) {
  const { companyId, branchId, actorId, locationId } = await getCashierScope(user);
  const eligible = await eligibleReceiverDelegates(companyId, branchId, locationId);
  if (delegateId === actorId || !eligible.some(({ id }) => id === delegateId))
    throw Forbidden('Choose an active receiver cashier at your branch and location');
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`receiver-delegation:${delegateId}`}, 0))`,
    );
    const session = await assertActiveSessionSvc({ cashierId: actorId, branchId, executor: tx });
    const [current] = await receiverDelegateQuery(tx)
      .where(and(eq(assignment.delegateId, delegateId), activeDelegation))
      .limit(1);
    if (current) throw Conflict('This cashier already has an active receiver assignment');
    const [created] = await tx
      .insert(assignment)
      .values({ sessionId: session.id, delegateId, mode })
      .returning({ id: assignment.id });
    return created!;
  });
}

export async function revokeReceiverDelegation(user: AuthUser, id: string) {
  const { companyId, branchId, actorId } = await getCashierScope(user);
  const [row] = await receiverDelegateQuery()
    .where(
      and(
        eq(assignment.id, id),
        eq(cashierSessions.cashierId, actorId),
        eq(cashierSessions.branchId, branchId),
        activeDelegation,
      ),
    )
    .limit(1);
  if (!row || row.companyId !== companyId) throw NotFound('Receiver delegation not found');
  const [revoked] = await db
    .update(assignment)
    .set({ revokedAt: new Date() })
    .where(and(eq(assignment.id, id), isNull(assignment.revokedAt)))
    .returning({ id: assignment.id });
  if (!revoked) throw NotFound('Receiver delegation not found');
  return revoked;
}

export async function requireActiveReceiverDelegation(
  input: { id: string; delegateId: string; companyId: string; branchId: string },
  executor: DbExecutor = db,
): Promise<ReceiverHandoverDelegation> {
  const query = receiverDelegateQuery(executor).where(
    and(
      eq(assignment.id, input.id),
      eq(assignment.delegateId, input.delegateId),
      eq(cashierSessions.branchId, input.branchId),
      activeDelegation,
    ),
  );
  const [row] = await (executor === db ? query : query.for('share'));
  if (!row || row.companyId !== input.companyId)
    throw Forbidden('This receiver delegation is no longer active');
  return {
    id: row.id,
    mode: row.mode,
    ownerId: row.ownerId,
    delegateId: row.delegateId,
    sessionId: row.sessionId,
  };
}

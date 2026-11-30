import { and, eq } from 'drizzle-orm';
import { auditLogs, cashierSessions } from '@/db/schemas';
import type { PendingReceiverHandover } from '@/shared/shipments/pending-receiver-handover';
import { Conflict, Forbidden } from '@/server/utils/http-error';
import type { DbExecutor } from '../../shipments/parcel-repositories/parcel-repository.types';
import { assertActiveSessionSvc } from '../service';
import { requireActiveReceiverDelegation } from './service';

export async function resolveReceiverHandoverCashier(
  pending: PendingReceiverHandover,
  actorId: string,
  tx: DbExecutor,
) {
  const delegation = pending.delegation;
  const cashierId = delegation?.ownerId ?? actorId;
  if (delegation && actorId !== cashierId) {
    if (delegation.mode !== 'cover' || actorId !== delegation.delegateId)
      throw Forbidden('The original receiver cashier must confirm this handover');
    await requireActiveReceiverDelegation(
      {
        id: delegation.id,
        delegateId: actorId,
        companyId: pending.companyId,
        branchId: pending.branchId,
      },
      tx,
    );
  }
  if (delegation) {
    const [session] = await tx
      .select({ id: cashierSessions.id })
      .from(cashierSessions)
      .where(
        and(
          eq(cashierSessions.id, delegation.sessionId),
          eq(cashierSessions.cashierId, cashierId),
          eq(cashierSessions.branchId, pending.branchId),
          eq(cashierSessions.status, 'ACTIVE'),
        ),
      )
      .for('share');
    if (!session) throw Conflict('This handover belongs to a closed cashier session');
    return cashierId;
  }
  await assertActiveSessionSvc({
    cashierId,
    branchId: pending.branchId,
    executor: tx,
  });
  return cashierId;
}

export async function recordReceiverDelegationWork(
  pending: PendingReceiverHandover,
  parcelId: string,
  actorId: string,
  state: 'prepared' | 'confirmed' | 'cancelled',
  tx: DbExecutor,
) {
  if (!pending.delegation || !pending.paymentPlan) return;
  const { id, ownerId, delegateId, sessionId, mode } = pending.delegation;
  await tx.insert(auditLogs).values({
    companyId: pending.companyId,
    actorUserId: actorId,
    entityType: 'parcel',
    entityId: parcelId,
    action: 'RECEIVER_DELEGATION_WORK',
    message:
      state === 'prepared'
        ? 'Delegated receiver handover prepared'
        : state === 'confirmed'
          ? 'Delegated receiver handover confirmed'
          : 'Delegated receiver handover cancelled',
    metadata: {
      delegationId: id,
      handoverId: pending.id,
      ownerId,
      delegateId,
      sessionId,
      mode,
      branchId: pending.branchId,
      state,
      amountPsw:
        state === 'cancelled'
          ? 0
          : pending.paymentPlan.principalPsw + pending.paymentPlan.storagePsw,
    },
  });
}

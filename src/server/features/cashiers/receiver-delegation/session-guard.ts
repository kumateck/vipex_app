import { and, eq, sql } from 'drizzle-orm';
import { cashierSessions, parcels } from '@/db/schemas';
import { Conflict, NotFound } from '@/server/utils/http-error';
import type { DbExecutor } from '../../shipments/parcel-repositories/parcel-repository.types';

export async function lockReceiverDelegationSessionForClose(id: string, tx: DbExecutor) {
  const [session] = await tx
    .select({
      id: cashierSessions.id,
      status: cashierSessions.status,
      branchId: cashierSessions.branchId,
    })
    .from(cashierSessions)
    .where(eq(cashierSessions.id, id))
    .for('update');
  if (!session) throw NotFound('Session not found');
  if (session.status !== 'ACTIVE') throw Conflict('This cashier session has already closed');

  const [pending] = await tx
    .select({ id: parcels.id })
    .from(parcels)
    .where(
      and(
        eq(parcels.destinationId, session.branchId),
        eq(parcels.isDeleted, false),
        sql`${parcels.pendingReceiverHandover}->'delegation'->>'sessionId' = ${id}`,
      ),
    )
    .limit(1);
  if (pending)
    throw Conflict('Finish pending delegated receiver handovers before closing this session');
}

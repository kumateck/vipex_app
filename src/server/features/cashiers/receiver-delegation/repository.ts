import { and, desc, eq, isNull, or, sql, inArray } from 'drizzle-orm';
import { alias, type AnyPgColumn } from 'drizzle-orm/pg-core';
import { db } from '@/db/config';
import {
  auditLogs,
  cashierSessions,
  parcels,
  receiverCashierDelegates,
  rolePermissions,
  users,
} from '@/db/schemas';
import { CashierType, UserStatus, UserType } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { DbExecutor } from '../../shipments/parcel-repositories/parcel-repository.types';

export const owner = alias(users, 'receiver_cashier_owner');
export const delegate = alias(users, 'receiver_cashier_delegate');
export const assignment = receiverCashierDelegates;

export function receiverCashier(user: {
  status: AnyPgColumn;
  cashierType: AnyPgColumn;
  userType: AnyPgColumn;
}) {
  return and(
    eq(user.status, UserStatus.ACTIVE),
    eq(user.userType, UserType.CASHIER),
    inArray(user.cashierType, [CashierType.TOBEPAID, CashierType.FULL]),
  );
}

export function receiverDelegateQuery(executor: DbExecutor = db) {
  return executor
    .select({
      id: assignment.id,
      sessionId: assignment.sessionId,
      mode: assignment.mode,
      revokedAt: assignment.revokedAt,
      ownerId: owner.id,
      ownerName: owner.fullname,
      delegateId: delegate.id,
      delegateName: delegate.fullname,
      branchId: cashierSessions.branchId,
      companyId: owner.companyId,
    })
    .from(assignment)
    .innerJoin(cashierSessions, eq(cashierSessions.id, assignment.sessionId))
    .innerJoin(owner, eq(owner.id, cashierSessions.cashierId))
    .innerJoin(delegate, eq(delegate.id, assignment.delegateId));
}

export const activeDelegation = and(
  isNull(assignment.revokedAt),
  eq(cashierSessions.status, 'ACTIVE'),
  eq(delegate.companyId, owner.companyId),
  eq(delegate.branchId, cashierSessions.branchId),
  eq(owner.branchId, cashierSessions.branchId),
  or(isNull(owner.locationId), eq(owner.locationId, delegate.locationId)),
  receiverCashier(owner),
  receiverCashier(delegate),
);

export function eligibleReceiverDelegates(
  companyId: string,
  branchId: string,
  locationId: string | null,
) {
  return db
    .selectDistinct({ id: users.id, fullname: users.fullname })
    .from(users)
    .innerJoin(
      rolePermissions,
      and(
        eq(rolePermissions.roleId, users.roleId),
        eq(rolePermissions.companyId, users.companyId),
        eq(rolePermissions.permission, PermissionKeys.CanCreateReceiverPayments),
      ),
    )
    .where(
      and(
        eq(users.companyId, companyId),
        eq(users.branchId, branchId),
        locationId ? eq(users.locationId, locationId) : undefined,
        receiverCashier(users),
      ),
    );
}

export async function getReceiverDelegationWork(
  companyId: string,
  branchId: string,
  userId: string,
) {
  const details = auditLogs.metadata;
  const rows = await db
    .select({
      parcelId: parcels.id,
      bookingCode: parcels.bookingCode,
      delegateName: users.fullname,
      sessionId: sql<string>`${details}->>'sessionId'`,
      state: sql<'prepared' | 'confirmed' | 'cancelled'>`${details}->>'state'`,
      amountPsw: sql<number>`coalesce((${details}->>'amountPsw')::int8, 0)`,
      workedAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .innerJoin(parcels, eq(parcels.id, auditLogs.entityId))
    .innerJoin(users, eq(users.id, sql<string>`${details}->>'delegateId'`))
    .where(
      and(
        eq(auditLogs.companyId, companyId),
        eq(parcels.companyId, companyId),
        eq(auditLogs.action, 'RECEIVER_DELEGATION_WORK'),
        sql`${details}->>'ownerId' = ${userId} and ${details}->>'branchId' = ${branchId}`,
      ),
    )
    .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
    .limit(300);
  return rows.map((row) => ({
    ...row,
    amountPsw: Number(row.amountPsw),
    workedAt: row.workedAt.toISOString(),
  }));
}

import { Elysia } from 'elysia';
import { eq } from 'drizzle-orm';
import { db, sql } from '@/db/config';
import {
  companies,
  consignmentItems,
  consignments,
  parcelReconciliationCases,
  parcels,
  payments,
  rolePermissions,
  roles,
  users,
} from '@/db/schemas';
import {
  ParcelReconciliationActionType,
  ParcelReconciliationCaseStatus,
  ParcelReconciliationCaseType,
  ParcelStatus,
} from '@/db/schemas/enums';
import { routes as reconciliationRoutes } from '@/server/features/shipments/parcel-routes/reconciliation';
import { errorHandler } from '@/server/middlewares/error-handler';
import { signAccessToken } from '@/server/utils/jwt';
import { PermissionKeys } from '@/shared/permissions/constants';
import { createIsolatedSchemaFixture } from './isolated-schema-fixture';

const tax = {
  netAmountPsw: 4000,
  vatPsw: 0,
  getfundPsw: 0,
  nhilPsw: 0,
  covidPsw: 0,
  taxTotalPsw: 0,
};

/** One company, an approver who may undo and a clerk who may not, on an isolated database. */
export async function createReconciliationUndoFixture() {
  const schema = await createIsolatedSchemaFixture('vipex_reconciliation_undo_test');
  await db.insert(companies).values({
    id: 'company',
    name: 'company',
    type: 'courier',
    code: 'company',
    createdBy: 'approver',
  });
  await db.insert(roles).values(
    ['approver', 'clerk'].map((id) => ({
      id,
      companyId: 'company',
      name: id,
      createdBy: 'approver',
    })),
  );
  await db.insert(users).values(
    ['approver', 'clerk'].map((id) => ({
      id,
      companyId: 'company',
      branchId: 'source',
      roleId: id,
      fullname: id,
      email: `${id}@example.test`,
      telephone: '0200000000',
      status: 0,
      createdBy: 'approver',
    })),
  );
  await db.insert(rolePermissions).values([
    {
      roleId: 'approver',
      companyId: 'company',
      permission: PermissionKeys.CanReverseParcelReconciliation,
    },
    {
      roleId: 'clerk',
      companyId: 'company',
      permission: PermissionKeys.CanExecuteParcelReconciliation,
    },
  ]);
  const app = new Elysia()
    .use(errorHandler)
    .group('/v1/shipments/parcels', (group) => group.use(reconciliationRoutes));

  return {
    cleanup: () => schema.cleanup(),
    async reset() {
      await sql`truncate parcels, payments, consignments, consignment_items, parcel_reconciliation_cases, audit_logs`;
    },
    /** Arrived parcel with one sender payment, on one consignment, plus an approved case. */
    async seedCase(
      actionType: ParcelReconciliationActionType = ParcelReconciliationActionType.VOID_AND_REFUND,
    ) {
      await db.insert(parcels).values({
        id: 'parcel',
        companyId: 'company',
        sourceId: 'source',
        destinationId: 'destination',
        bookingId: 'booking',
        bookingCode: 'BOOK1',
        trackingCode: 'TRACK1',
        senderId: 'sender',
        receiverId: 'receiver',
        chargePsw: 4000,
        plannedToBePaidPsw: 0,
        method: 0,
        status: ParcelStatus.ARRIVED_AT_DESTINATION,
        parcelDetails: 'Box',
        parcelContent: 'Clothes',
      });
      await db.insert(payments).values({
        id: 'payment',
        companyId: 'company',
        branchId: 'source',
        parcelId: 'parcel',
        cashierUserId: 'approver',
        grossAmountPsw: 4000,
        ...tax,
      });
      await db.insert(consignments).values({
        id: 'consignment',
        companyId: 'company',
        sourceId: 'source',
        destinationId: 'destination',
        consignmentDate: new Date('2026-12-15'),
        serialForDay: 1,
        code: '20261215-1',
        createdBy: 'approver',
      });
      await db
        .insert(consignmentItems)
        .values({ consignmentId: 'consignment', parcelId: 'parcel' });
      await db.insert(parcelReconciliationCases).values({
        id: 'case',
        companyId: 'company',
        parcelId: 'parcel',
        caseType: ParcelReconciliationCaseType.WRONG_PARCEL_TYPE,
        actionType,
        status: ParcelReconciliationCaseStatus.APPROVED,
        notes: 'Wrong receipt',
        requestedBy: 'clerk',
        approvedBy: 'approver',
      });
    },
    parcel: async () => (await db.select().from(parcels).where(eq(parcels.id, 'parcel')))[0]!,
    payment: async () => (await db.select().from(payments).where(eq(payments.id, 'payment')))[0]!,
    item: async () =>
      (await db.select().from(consignmentItems).where(eq(consignmentItems.parcelId, 'parcel')))[0]!,
    reconciliationCase: async () =>
      (
        await db
          .select()
          .from(parcelReconciliationCases)
          .where(eq(parcelReconciliationCases.id, 'case'))
      )[0]!,
    async http(path: string, body: unknown, actor = 'approver') {
      const token = await signAccessToken({
        sub: actor,
        email: `${actor}@example.test`,
        companyId: 'company',
        roleId: actor,
      });
      return app.handle(
        new Request(`http://localhost/v1/shipments/parcels/${path}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
      );
    },
  };
}
export type ReconciliationUndoFixture = Awaited<ReturnType<typeof createReconciliationUndoFixture>>;

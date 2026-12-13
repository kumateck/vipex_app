import { db } from '@/db/config';
import {
  branches,
  consignmentItems,
  consignments,
  deliveries,
  parcelDiscrepancies,
  parcelInternalHolders,
  parcelInternalTransferItems,
  parcelInternalTransfers,
  parcelReconciliationCases,
  parcels,
  rolePermissions,
  users,
  warehouses,
} from '@/db/schemas';
import {
  BranchType,
  ConsignmentReceivingStatus,
  ParcelInternalTransferStatus,
  ParcelReconciliationCaseStatus,
  ParcelStatus,
} from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';

export async function seedAuditOperations() {
  const time = new Date('2026-10-22T23:59:59.999Z');
  const after = new Date('2026-10-23T00:00:00.000Z');
  const office = { companyId: 'company', createdBy: 'auditor' };
  const grants = {
    auditor: {
      branchId: 'hq',
      permissions: [
        PermissionKeys.CanViewAuditParcelOperations,
        PermissionKeys.CanViewAuditParcelExceptions,
      ],
    },
    'branch-staff': {
      branchId: 'accra',
      permissions: [PermissionKeys.CanViewAuditParcelOperations],
    },
    'exception-auditor': {
      branchId: 'accra',
      permissions: [PermissionKeys.CanViewAuditParcelExceptions],
    },
    'finance-only': { branchId: 'hq', permissions: [PermissionKeys.CanViewAuditLedgerEvidence] },
  };
  await db.insert(branches).values([
    { ...office, id: 'hq', name: 'Head Office', type: BranchType.HEADOFFICE },
    { ...office, id: 'accra', name: 'Accra' },
    { ...office, id: 'kumasi', name: 'Kumasi' },
    { ...office, id: 'tamale', name: 'Tamale' },
    { ...office, id: 'foreign', companyId: 'foreign-company', name: 'Foreign' },
  ]);
  await db.insert(users).values(
    Object.entries(grants).map(([id, { branchId }]) => ({
      ...office,
      id,
      branchId,
      roleId: id,
      fullname: id === 'auditor' ? 'Ama Mensah' : 'Kojo Boateng',
      email: `${id}@example.test`,
      telephone: '0240000000',
    })),
  );
  await db
    .insert(rolePermissions)
    .values(
      Object.entries(grants).flatMap(([roleId, { permissions }]) =>
        permissions.map((permission) => ({ roleId, companyId: office.companyId, permission })),
      ),
    );

  const parcel = {
    ...office,
    sourceId: 'accra',
    destinationId: 'kumasi',
    bookingId: 'booking',
    senderId: 'sender',
    receiverId: 'receiver',
    parcelDetails: 'box',
    parcelContent: 'clothes',
    createdAt: time,
  };
  const bookings = [
    { ...parcel, id: 'delivered', status: ParcelStatus.DELIVERED_BY_OFFICE, receivedAt: time },
    { ...parcel, id: 'returned', status: ParcelStatus.RETURNED_TO_OFFICE, receivedAt: time },
    {
      ...parcel,
      id: 'deleted',
      status: ParcelStatus.DELIVERED_BY_OFFICE,
      isDeleted: true,
      receivedAt: time,
    },
    { ...parcel, id: 'pending', status: ParcelStatus.IN_TRANSIT },
    { ...parcel, id: 'other-branch', sourceId: 'tamale' },
    { ...parcel, id: 'foreign', companyId: 'foreign-company', sourceId: 'foreign' },
    { ...parcel, id: 'next-day', createdAt: after },
  ];
  await db.insert(parcels).values(
    bookings.map((item) => ({
      ...item,
      bookingCode: `B-${item.id}`,
      trackingCode: `T-${item.id}`,
    })),
  );
  await db.insert(deliveries).values([
    {
      id: 'old',
      parcelId: 'delivered',
      deliveredAt: new Date('2026-10-22T05:00:00Z'),
      createdBy: 'auditor',
    },
    { id: 'real', parcelId: 'delivered', deliveredAt: after, createdBy: 'auditor' },
    {
      id: 'void',
      parcelId: 'delivered',
      deliveredAt: new Date('2026-10-24T00:00:00Z'),
      createdBy: 'auditor',
      isDeleted: true,
    },
    { id: 'stale', parcelId: 'returned', deliveredAt: time, createdBy: 'auditor' },
  ]);
  await db
    .insert(warehouses)
    .values({ ...office, branchId: 'accra', id: 'warehouse', name: 'Central store' });
  await db.insert(parcelInternalHolders).values({
    companyId: 'company',
    parcelId: 'pending',
    branchId: 'accra',
    warehouseId: 'warehouse',
    updatedBy: 'auditor',
  });
  const manifest = { ...office, sourceId: 'accra', destinationId: 'kumasi', consignmentDate: time };
  await db.insert(consignments).values([
    { ...manifest, id: 'manifest', code: 'M-1', serialForDay: 1 },
    { ...manifest, id: 'empty', code: 'M-2', serialForDay: 2 },
    {
      ...manifest,
      id: 'flagged',
      code: 'M-3',
      serialForDay: 3,
      status: ConsignmentReceivingStatus.CLOSED_WITH_EXCEPTIONS,
    },
  ]);
  await db.insert(consignmentItems).values([
    { consignmentId: 'manifest', parcelId: 'delivered', arrivedAt: time, arrivedBy: 'auditor' },
    { consignmentId: 'manifest', parcelId: 'pending' },
    { consignmentId: 'manifest', parcelId: 'deleted', removedAt: time },
  ]);
  await db.insert(parcelInternalTransfers).values([
    {
      ...office,
      id: 'transfer-pending',
      branchId: 'accra',
      transferredBy: 'auditor',
      transferredAt: time,
    },
    {
      ...office,
      id: 'transfer-complete',
      branchId: 'accra',
      transferredBy: 'auditor',
      transferredAt: time,
      status: ParcelInternalTransferStatus.ACKNOWLEDGED,
      acknowledgedAt: after,
      acknowledgedBy: 'branch-staff',
    },
  ]);
  await db.insert(parcelInternalTransferItems).values([
    { transferId: 'transfer-pending', parcelId: 'pending' },
    { transferId: 'transfer-pending', parcelId: 'returned' },
    { transferId: 'transfer-complete', parcelId: 'delivered' },
  ]);
  await db.insert(parcelDiscrepancies).values([
    {
      ...office,
      id: 'unmatched',
      branchId: 'accra',
      consignmentId: 'manifest',
      discrepancyType: 'physical_missing_in_system',
      createdAt: time,
    },
    {
      ...office,
      id: 'resolved',
      branchId: 'accra',
      parcelId: 'returned',
      discrepancyType: 'record_not_physical',
      createdAt: time,
      status: 1,
    },
    { ...office, id: 'no-branch', discrepancyType: 'physical_missing_in_system', createdAt: time },
  ]);
  await db.insert(parcelReconciliationCases).values([
    {
      companyId: 'company',
      id: 'requested',
      parcelId: 'pending',
      requestedBy: 'branch-staff',
      requestedAt: time,
      proposedChargePsw: 100,
    },
    {
      companyId: 'company',
      id: 'executed',
      parcelId: 'returned',
      requestedBy: 'branch-staff',
      requestedAt: time,
      status: ParcelReconciliationCaseStatus.EXECUTED,
      executedAt: after,
      executedBy: 'auditor',
      voidedPaymentCount: 2,
    },
    {
      companyId: 'company',
      id: 'open-approved',
      parcelId: 'delivered',
      requestedBy: 'branch-staff',
      requestedAt: time,
      status: ParcelReconciliationCaseStatus.APPROVED,
      approvedAt: after,
      approvedBy: 'auditor',
    },
    {
      companyId: 'company',
      id: 'invalid-link',
      parcelId: 'foreign',
      requestedBy: 'branch-staff',
      requestedAt: time,
    },
  ]);
}

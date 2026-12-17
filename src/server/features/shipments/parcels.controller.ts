import { getParcelHistorySvc } from './parcel-history/parcel-history.service';
import { executeParcelStorageClearanceSvc } from './parcel-storage-clearance-execution.service';
import { buildPaginationMeta } from '@/server/utils/pagination';
import {
  approveParcelReconciliationCaseSvc,
  createParcelSvc,
  executeParcelReconciliationCaseSvc,
  getParcelFullDetailsSvc,
  getParcelSvc,
  listEligibleParcelCorrectionSessionsSvc,
  listParcelReconciliationCasesSvc,
  listParcelDispositionActionsSvc,
  listOpenParcelDiscrepanciesSvc,
  logParcelDiscrepancySvc,
  logParcelStickerPrintSvc,
  markParcelReceivedSvc,
  recordParcelDispositionActionSvc,
  requestParcelReconciliationCaseSvc,
  resolveParcelDiscrepancySvc,
  reverseParcelReconciliationCaseSvc,
  setPlannedToBePaidSvc,
  softDeleteParcelSvc,
  updateParcelSvc,
} from './parcels.service';
import { markIncomingParcelsArrivedSvc } from './parcel-bulk-receiving.service';
import {
  approveParcelStorageClearanceSvc,
  createParcelStorageClearanceSvc,
  rejectParcelStorageClearanceSvc,
  resubmitParcelStorageClearanceSvc,
  returnParcelStorageClearanceForReviewSvc,
} from './parcel-storage-clearance.service';
import { listParcelStorageClearancesSvc } from './parcel-storage-clearance-list.service';

export { listParcelsCtrl } from './parcel-list.controller';

export const getParcelByIdCtrl = getParcelSvc;
export async function getParcelDetailsCtrl(
  id: string,
  scope: { companyId?: string | null; pickupQueueTodayOnly?: boolean } = {},
) {
  const result = await getParcelFullDetailsSvc(id, scope);
  return {
    summary: result.summary,
    parcel: {
      ...result.parcel,
      createdAt: result.parcel.createdAt.toISOString(),
      updatedAt: result.parcel.updatedAt.toISOString(),
      receivedAt: result.parcel.receivedAt ? result.parcel.receivedAt.toISOString() : null,
      confirmedAt: result.parcel.confirmedAt ? result.parcel.confirmedAt.toISOString() : null,
      deletedAt: result.parcel.deletedAt ? result.parcel.deletedAt.toISOString() : null,
    },
    payments: result.payments.map((payment) => ({
      ...payment,
      receivedAt: payment.receivedAt.toISOString(),
      createdAt: payment.createdAt.toISOString(),
      voidedAt: payment.voidedAt ? payment.voidedAt.toISOString() : null,
    })),
    delivery: result.delivery
      ? {
          ...result.delivery,
          signatureImage: result.delivery.signatureImage ?? null,
          receiverCalledConfirmedAt: result.delivery.receiverCalledConfirmedAt
            ? result.delivery.receiverCalledConfirmedAt.toISOString()
            : null,
          deliveredAt: result.delivery.deliveredAt
            ? result.delivery.deliveredAt.toISOString()
            : null,
          confirmedAt: result.delivery.confirmedAt
            ? result.delivery.confirmedAt.toISOString()
            : null,
          createdAt: result.delivery.createdAt.toISOString(),
          updatedAt: result.delivery.updatedAt.toISOString(),
        }
      : null,
    consignments: result.consignments.map((consignment) => ({
      ...consignment,
      consignmentDate: consignment.consignmentDate.toISOString(),
      addedAt: consignment.addedAt.toISOString(),
      removedAt: consignment.removedAt ? consignment.removedAt.toISOString() : null,
    })),
    pickupQueue: result.pickupQueue
      ? {
          ...result.pickupQueue,
          queueDate: result.pickupQueue.queueDate.toISOString(),
          queuedAt: result.pickupQueue.queuedAt.toISOString(),
          endedAt: result.pickupQueue.endedAt ? result.pickupQueue.endedAt.toISOString() : null,
          createdAt: result.pickupQueue.createdAt.toISOString(),
          updatedAt: result.pickupQueue.updatedAt.toISOString(),
        }
      : null,
    internalHolder: result.internalHolder
      ? {
          ...result.internalHolder,
          updatedAt: result.internalHolder.updatedAt.toISOString(),
        }
      : null,
    dispositionActions: result.dispositionActions.map((row) => ({
      ...row,
      performedAt: row.performedAt ? row.performedAt.toISOString() : null,
      createdAt: row.createdAt ? row.createdAt.toISOString() : null,
    })),
    storageWaivers: result.storageWaivers.map((row) => ({
      ...row,
      waivedAt: row.waivedAt ? row.waivedAt.toISOString() : null,
      accountingPostedAt: row.accountingPostedAt ? row.accountingPostedAt.toISOString() : null,
      createdAt: row.createdAt ? row.createdAt.toISOString() : null,
    })),
    storageSettlement: result.storageSettlement,
    openStorageClearance: result.openStorageClearance ?? null,
    userNames: result.userNames,
  };
}
export const getParcelHistoryCtrl = getParcelHistorySvc;
export const createParcelCtrl = createParcelSvc;
export const updateParcelCtrl = updateParcelSvc;
export const markParcelReceivedCtrl = markParcelReceivedSvc;
export const markIncomingParcelsArrivedCtrl = markIncomingParcelsArrivedSvc;
export const setPlannedToBePaidCtrl = setPlannedToBePaidSvc;
export const logParcelDiscrepancyCtrl = logParcelDiscrepancySvc;
export const logParcelStickerPrintCtrl = logParcelStickerPrintSvc;
export const softDeleteParcelCtrl = softDeleteParcelSvc;
export const listParcelDispositionActionsCtrl = listParcelDispositionActionsSvc;
export const recordParcelDispositionActionCtrl = recordParcelDispositionActionSvc;

export const createParcelStorageClearanceCtrl = createParcelStorageClearanceSvc;
export const approveParcelStorageClearanceCtrl = approveParcelStorageClearanceSvc;
export const rejectParcelStorageClearanceCtrl = rejectParcelStorageClearanceSvc;
export const returnParcelStorageClearanceForReviewCtrl = returnParcelStorageClearanceForReviewSvc;
export const resubmitParcelStorageClearanceCtrl = resubmitParcelStorageClearanceSvc;
export const executeParcelStorageClearanceCtrl = executeParcelStorageClearanceSvc;

export async function listParcelStorageClearancesCtrl(input: {
  companyId: string;
  branchId?: string | null;
  statuses?: number[] | null;
  search?: string | null;
  page: number;
  pageSize: number;
}) {
  const page = Math.max(1, Number(input.page || 1));
  const pageSize = Math.max(1, Math.min(100, Number(input.pageSize || 20)));
  const { data, totalRecords } = await listParcelStorageClearancesSvc({
    companyId: input.companyId,
    branchId: input.branchId ?? null,
    statuses: input.statuses ?? null,
    search: input.search?.trim() || null,
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  return { data, meta: buildPaginationMeta({ totalRecords, page, pageSize }) };
}

export async function listOpenParcelDiscrepanciesCtrl(input: {
  companyId: string;
  branchId?: string | null;
  page: number;
  pageSize: number;
  search?: string | null;
}) {
  const page = Math.max(1, Number(input.page || 1));
  const pageSize = Math.max(1, Math.min(100, Number(input.pageSize || 20)));
  const { data, totalRecords } = await listOpenParcelDiscrepanciesSvc({
    companyId: input.companyId,
    branchId: input.branchId ?? null,
    search: input.search?.trim() || null,
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });

  return {
    data,
    meta: buildPaginationMeta({ totalRecords, page, pageSize }),
  };
}

export const resolveParcelDiscrepancyCtrl = resolveParcelDiscrepancySvc;

export async function requestParcelReconciliationCaseCtrl(input: {
  companyId: string;
  actorUserId: string;
  parcelId: string;
  linkedParcelId?: string | null;
  caseType: number;
  notes: string;
  evidenceUrl?: string | null;
  actionType?: number | null;
  cashierSessionId?: string | null;
  correctedChargeCedis?: number | string | null;
  correctedPlannedToBePaidCedis?: number | string | null;
}) {
  return requestParcelReconciliationCaseSvc(input);
}

export async function listEligibleParcelCorrectionSessionsCtrl(input: {
  companyId: string;
  parcelId: string;
}) {
  const sessions = await listEligibleParcelCorrectionSessionsSvc(input);
  return sessions.map((session) => ({
    ...session,
    scheduledStartTime: session.scheduledStartTime.toISOString(),
    scheduledEndTime: session.scheduledEndTime.toISOString(),
    actualStartTime: session.actualStartTime?.toISOString() ?? null,
    actualEndTime: session.actualEndTime?.toISOString() ?? null,
  }));
}

export async function approveParcelReconciliationCaseCtrl(input: {
  caseId: string;
  companyId: string;
  actorUserId: string;
  actionType: number;
  resolutionNote?: string | null;
}) {
  return approveParcelReconciliationCaseSvc(input);
}

export async function executeParcelReconciliationCaseCtrl(input: {
  caseId: string;
  companyId: string;
  actorUserId: string;
  executionNote?: string | null;
}) {
  return executeParcelReconciliationCaseSvc(input);
}

export async function reverseParcelReconciliationCaseCtrl(
  input: Parameters<typeof reverseParcelReconciliationCaseSvc>[0],
) {
  return reverseParcelReconciliationCaseSvc(input);
}

export async function listParcelReconciliationCasesCtrl(input: {
  companyId: string;
  statuses?: number[] | null;
  branchId?: string | null;
  page: number;
  pageSize: number;
  search?: string | null;
}) {
  const page = Math.max(1, Number(input.page || 1));
  const pageSize = Math.max(1, Math.min(100, Number(input.pageSize || 20)));
  const { data, totalRecords } = await listParcelReconciliationCasesSvc({
    companyId: input.companyId,
    statuses: input.statuses ?? null,
    branchId: input.branchId ?? null,
    limit: pageSize,
    offset: (page - 1) * pageSize,
    search: input.search?.trim() || null,
  });

  return {
    data: data.map((row) => ({
      ...row,
      requestedAt: row.requestedAt.toISOString(),
      effectiveAt: row.effectiveAt?.toISOString() ?? null,
      sessionScheduledStartTime: row.sessionScheduledStartTime?.toISOString() ?? null,
      sessionScheduledEndTime: row.sessionScheduledEndTime?.toISOString() ?? null,
      approvedAt: row.approvedAt ? row.approvedAt.toISOString() : null,
      executedAt: row.executedAt ? row.executedAt.toISOString() : null,
    })),
    meta: buildPaginationMeta({ totalRecords, page, pageSize }),
  };
}
export async function updateParcelShelfPickerCtrl(
  input: Parameters<
    typeof import('./shelf-picker-assignment.service').updateParcelShelfPickerSvc
  >[0],
) {
  const { updateParcelShelfPickerSvc } = await import('./shelf-picker-assignment.service');
  return updateParcelShelfPickerSvc(input);
}

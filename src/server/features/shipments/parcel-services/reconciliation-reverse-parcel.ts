import { ParcelStatus } from '@/db/schemas';
import { BadRequest, Conflict, NotFound } from '../../../utils/http-error';
import {
  hasActiveParcelWithTrackingCodeRepo,
  listLegacyUnlinkedConsignmentIdsRepo,
  listPaymentIdsVoidedByCaseRepo,
  lockParcelForReversalRepo,
  relinkConsignmentItemsRepo,
  restorePaymentsVoidedByCaseRepo,
} from '../parcel-reconciliation-reverse.repository';
import { updateParcelRepo } from '../parcels.repository';
import type { DbExecutor } from './helpers';
import {
  reconciliationDeleteReasonPrefix,
  resolveRestoreStatus,
  type ReconciliationParcelSnapshot,
} from './reconciliation-reverse-rules';

export type ParcelReversalResult = {
  parcelId: string;
  trackingCode: string;
  restoredStatus: number;
  restoredPaymentIds: string[];
  voidedPaymentIdsLeft: string[];
  relinkedConsignmentIds: string[];
};

/** Brings one cancelled parcel back exactly as execution found it. */
export async function reverseCancelledParcel(
  input: {
    caseId: string;
    companyId: string;
    executedAt: Date;
    parcelId: string;
    snapshot: ReconciliationParcelSnapshot | null;
    restoreStatus: number | null | undefined;
    restorePayments: boolean;
  },
  tx: DbExecutor,
): Promise<ParcelReversalResult> {
  const parcel = await lockParcelForReversalRepo(input.parcelId, tx);
  if (!parcel || parcel.companyId !== input.companyId) throw NotFound('Parcel not found');
  const reasonPrefix = reconciliationDeleteReasonPrefix(input.caseId);
  if (
    !parcel.isDeleted ||
    parcel.status !== ParcelStatus.CANCELLED ||
    !parcel.deleteReason?.startsWith(reasonPrefix)
  ) {
    throw Conflict(
      `Parcel ${parcel.trackingCode} changed after this case was executed; it cannot be undone here`,
    );
  }
  if (await hasActiveParcelWithTrackingCodeRepo(parcel.trackingCode, parcel.id, tx)) {
    throw Conflict(`Another active parcel already uses tracking code ${parcel.trackingCode}`);
  }

  const restoredStatus = resolveRestoreStatus(input.snapshot, input.restoreStatus);
  if (restoredStatus == null) {
    throw BadRequest(
      `This case did not record the earlier status of ${parcel.trackingCode}; choose the status to restore`,
    );
  }

  const voidedIds =
    input.snapshot?.voidedPaymentIds ??
    (await listPaymentIdsVoidedByCaseRepo(parcel.id, reasonPrefix, tx));
  const restoredPaymentIds = input.restorePayments
    ? await restorePaymentsVoidedByCaseRepo(parcel.id, voidedIds, reasonPrefix, tx)
    : [];

  const unlinkedIds =
    input.snapshot?.unlinkedConsignmentIds ??
    (await listLegacyUnlinkedConsignmentIdsRepo(parcel.id, input.executedAt, tx));
  const relinkedConsignmentIds = await relinkConsignmentItemsRepo(parcel.id, unlinkedIds, tx);

  const updated = await updateParcelRepo(
    parcel.id,
    {
      status: restoredStatus,
      isDeleted: false,
      deletedBy: null,
      deletedAt: null,
      deleteReason: null,
      updatedAt: new Date(),
    },
    tx,
    ParcelStatus.CANCELLED,
  );
  if (!updated) throw Conflict('Parcel changed while undoing; try again');

  return {
    parcelId: parcel.id,
    trackingCode: parcel.trackingCode,
    restoredStatus,
    restoredPaymentIds,
    voidedPaymentIdsLeft: voidedIds.filter((id) => !restoredPaymentIds.includes(id)),
    relinkedConsignmentIds,
  };
}

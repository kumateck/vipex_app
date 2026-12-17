import { ParcelReconciliationCaseStatus } from '@/db/schemas';
import { db } from '@/db/config';
import { BadRequest, Conflict, NotFound } from '../../../utils/http-error';
import { listPaymentsForParcelRepo } from '../../payments/repository';
import { recordAuditLog } from '../../audit/logger';
import { updateParcelReconciliationCaseRepo } from '../parcel-reconciliation-cases.repository';
import {
  lockParcelForReversalRepo,
  lockParcelReconciliationCaseRepo,
} from '../parcel-reconciliation-reverse.repository';
import { updateParcelRepo } from '../parcels.repository';
import { isOriginalSessionAmountCorrection, type DbExecutor } from './helpers';
import { reverseCancelledParcel, type ParcelReversalResult } from './reconciliation-reverse-parcel';
import { hasReversalRecord, readExecutionRecord } from './reconciliation-reverse-rules';

export type ReverseParcelReconciliationCaseInput = {
  caseId: string;
  companyId: string;
  actorUserId: string;
  reason: string;
  restorePayments: boolean;
  /** Only used for cases executed before the parcel status was recorded. */
  restoreStatus?: number | null;
};

type CaseRow = NonNullable<Awaited<ReturnType<typeof lockParcelReconciliationCaseRepo>>>;

/** Undoes an amount correction while the parcel still holds the corrected amounts. */
async function reverseAmountCorrection(existing: CaseRow, tx: DbExecutor) {
  const parcel = await lockParcelForReversalRepo(existing.parcelId, tx);
  if (!parcel) throw NotFound('Parcel not found');
  if (
    existing.originalChargePsw == null ||
    existing.originalPlannedToBePaidPsw == null ||
    parcel.chargePsw !== existing.proposedChargePsw ||
    parcel.plannedToBePaidPsw !== existing.proposedPlannedToBePaidPsw
  ) {
    throw Conflict('Parcel amounts changed after this correction; open a new case instead');
  }
  if ((await listPaymentsForParcelRepo(parcel.id, tx)).length > 0) {
    throw Conflict(
      'The parcel has been paid since this correction; use the void or refund workflow',
    );
  }
  await updateParcelRepo(
    parcel.id,
    {
      chargePsw: existing.originalChargePsw,
      plannedToBePaidPsw: existing.originalPlannedToBePaidPsw,
      updatedAt: new Date(),
    },
    tx,
  );
  return {
    trackingCode: parcel.trackingCode,
    restoredAmounts: {
      chargePsw: existing.originalChargePsw,
      plannedToBePaidPsw: existing.originalPlannedToBePaidPsw,
    },
  };
}

export async function reverseParcelReconciliationCaseSvc(
  input: ReverseParcelReconciliationCaseInput,
) {
  const reason = input.reason.trim();
  if (reason.length < 3) throw BadRequest('Give a reason of at least 3 characters');

  return db.transaction(async (tx) => {
    const existing = await lockParcelReconciliationCaseRepo(input.caseId, tx);
    if (!existing || existing.companyId !== input.companyId) throw NotFound('Case not found');
    if (
      existing.status !== ParcelReconciliationCaseStatus.EXECUTED ||
      hasReversalRecord(existing.metadata)
    ) {
      throw BadRequest('Only executed cases that have not been undone can be undone');
    }
    if (!existing.executedAt) throw BadRequest('Case has no execution time');

    const reversedAt = new Date();
    const parcelResults: ParcelReversalResult[] = [];
    let amountResult: Awaited<ReturnType<typeof reverseAmountCorrection>> | null = null;

    if (isOriginalSessionAmountCorrection(existing.actionType)) {
      amountResult = await reverseAmountCorrection(existing, tx);
    } else {
      const record = readExecutionRecord(existing.metadata);
      if (!record) throw BadRequest('This case did not record which parcels it changed');
      for (const parcelId of record.touchedParcelIds) {
        parcelResults.push(
          await reverseCancelledParcel(
            {
              caseId: existing.id,
              companyId: input.companyId,
              executedAt: existing.executedAt,
              parcelId,
              snapshot: record.parcels?.find((row) => row.parcelId === parcelId) ?? null,
              restoreStatus: input.restoreStatus,
              restorePayments: input.restorePayments,
            },
            tx,
          ),
        );
      }
    }

    const reversal = {
      reversedAt: reversedAt.toISOString(),
      reversedBy: input.actorUserId,
      reason,
      restorePayments: input.restorePayments,
      parcels: parcelResults,
      amounts: amountResult?.restoredAmounts ?? null,
    };
    await updateParcelReconciliationCaseRepo(
      existing.id,
      {
        status: ParcelReconciliationCaseStatus.REVERSED,
        metadata: { ...(existing.metadata as Record<string, unknown> | null), reversal },
      },
      tx,
    );

    const trackingCodes = amountResult
      ? [amountResult.trackingCode]
      : parcelResults.map((row) => row.trackingCode);
    await recordAuditLog({
      companyId: input.companyId,
      actorUserId: input.actorUserId,
      entityType: 'parcel_reconciliation_case',
      entityId: existing.id,
      action: 'PARCEL_RECONCILIATION_CASE_REVERSED',
      message: `Reconciliation case undone for ${trackingCodes.join(', ')}`,
      metadata: { caseType: existing.caseType, actionType: existing.actionType, ...reversal },
    });

    return {
      id: existing.id,
      restoredParcelIds: parcelResults.map((row) => row.parcelId),
      restoredPayments: parcelResults.reduce((sum, row) => sum + row.restoredPaymentIds.length, 0),
      relinkedConsignments: parcelResults.reduce(
        (sum, row) => sum + row.relinkedConsignmentIds.length,
        0,
      ),
      restoredAmounts: amountResult?.restoredAmounts ?? null,
    };
  });
}

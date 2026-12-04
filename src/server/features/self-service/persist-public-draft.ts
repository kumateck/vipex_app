import type { PublicDraftResult } from './public-draft.types';
import { recoverSubmittedDraft, saveSubmissionReceipt } from './submission-receipt';
import { db } from '@/db/config';
import { Conflict } from '@/server/utils/http-error';
import { createSelfServiceDraftsRepo } from './drafts.repository';
import { DatabaseSelfServiceSessionStore } from './session-store';
import {
  consumeSelfServiceSessionInTransaction,
  continueSelfServiceSessionSvc,
} from './session.service';

export async function persistPublicDraft(input: {
  sessionToken: string;
  fingerprint: string;
  applyQuota?: (
    tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  ) => Promise<string | undefined>;
  branchName: string;
  /** One draft, or every draft of a multiple-receiver submission (all saved or none). */
  drafts: Parameters<typeof createSelfServiceDraftsRepo>[0];
}): Promise<PublicDraftResult> {
  const branchId = input.drafts[0]?.branchId;
  if (!branchId) throw Conflict('Unable to submit your booking right now. Please retry.');
  try {
    return await db.transaction(async (tx) => {
      const cache = new DatabaseSelfServiceSessionStore(tx);
      const consumed = await consumeSelfServiceSessionInTransaction(
        {
          branchId,
          sessionToken: input.sessionToken,
        },
        tx,
      );
      const bookingCooldownUntil = await input.applyQuota?.(tx);
      // A draft may only be inserted after this request wins token consumption.
      const created = await createSelfServiceDraftsRepo(
        input.drafts.map((draft) => ({ ...draft, branchId: consumed.branchId })),
        tx,
      );
      const first = created[0];
      if (!first || created.length !== input.drafts.length)
        throw Conflict('Unable to submit your booking right now. Please retry.');
      const groupId = first.groupId;
      const nextSession = bookingCooldownUntil
        ? null
        : await continueSelfServiceSessionSvc(consumed, cache, input.sessionToken);
      const result = {
        draftId: first.id,
        ...(groupId
          ? {
              groupId,
              drafts: created.map((draft, index) => ({
                draftId: draft.id,
                position: draft.groupPosition ?? index + 1,
              })),
            }
          : {}),
        expiresAt: first.expiresAt.toISOString(),
        bookingsCompleted: consumed.bookingNumber,
        ...(bookingCooldownUntil ? { bookingCooldownUntil } : {}),
        nextSession: nextSession ? { ...nextSession, branchName: input.branchName } : null,
      };
      await saveSubmissionReceipt(
        {
          token: input.sessionToken,
          branchId,
          fingerprint: input.fingerprint,
          result,
        },
        cache,
      );
      return result;
    });
  } catch (error) {
    return recoverSubmittedDraft(error, input.sessionToken, branchId, input.fingerprint);
  }
}

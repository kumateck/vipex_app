import type { PublicDraftResult } from './public-draft.types';
import { recoverSubmittedDraft, saveSubmissionReceipt } from './submission-receipt';
import { db } from '@/db/config';
import { Conflict } from '@/server/utils/http-error';
import { createSelfServiceDraftRepo } from './drafts.repository';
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
  values: Parameters<typeof createSelfServiceDraftRepo>[0];
}): Promise<PublicDraftResult> {
  try {
    return await db.transaction(async (tx) => {
      const cache = new DatabaseSelfServiceSessionStore(tx);
      const consumed = await consumeSelfServiceSessionInTransaction(
        {
          branchId: input.values.branchId,
          sessionToken: input.sessionToken,
        },
        tx,
      );
      const bookingCooldownUntil = await input.applyQuota?.(tx);
      // A draft may only be inserted after this request wins token consumption.
      const created = await createSelfServiceDraftRepo(
        { ...input.values, branchId: consumed.branchId },
        tx,
      );
      if (!created) throw Conflict('Unable to submit your booking right now. Please retry.');
      const nextSession = bookingCooldownUntil
        ? null
        : await continueSelfServiceSessionSvc(consumed, cache, input.sessionToken);
      const result = {
        draftId: created.id,
        expiresAt: created.expiresAt.toISOString(),
        bookingsCompleted: consumed.bookingNumber,
        ...(bookingCooldownUntil ? { bookingCooldownUntil } : {}),
        nextSession: nextSession ? { ...nextSession, branchName: input.branchName } : null,
      };
      await saveSubmissionReceipt(
        {
          token: input.sessionToken,
          branchId: input.values.branchId,
          fingerprint: input.fingerprint,
          result,
        },
        cache,
      );
      return result;
    });
  } catch (error) {
    return recoverSubmittedDraft(
      error,
      input.sessionToken,
      input.values.branchId,
      input.fingerprint,
    );
  }
}

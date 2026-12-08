import type { ParcelCallNotificationSummary } from '@/shared/notification-hub';
import type { CallCenterAttempt } from '@/shared/shipments/call-center-attempt';
import { requireModuleEnabled, type AuthUser } from '@/server/plugins/auth';
import { isHttpError } from '@/server/utils/http-error';
import { resendParcelCallNotificationSvc } from '../notification-hub/services';
import { buildParcelNotificationFailure } from '../notification-hub/utils';

export async function notifySavedCallAttempt(
  user: AuthUser,
  parcelId: string,
  attempt: CallCenterAttempt,
): Promise<ParcelCallNotificationSummary | null> {
  const arrival = attempt.arrivalAction === 'send_sms';
  const outcome = arrival ? 'arrival' : attempt.outcome;
  if (
    !outcome ||
    outcome === 'keep_current' ||
    (!arrival && !attempt.sendSms && !attempt.sendEmail)
  )
    return null;

  try {
    await requireModuleEnabled('notification_hub')({ user });
    return await resendParcelCallNotificationSvc({
      companyId: user.companyId ?? '',
      branchId: user.branchId ?? '',
      locationId: user.locationId,
      actorUserId: user.sub,
      parcelId,
      expectedOutcome: outcome,
      expectedAttemptId: attempt.id,
      isResend: false,
      sendSms: arrival || Boolean(attempt.sendSms),
      sendEmail: Boolean(attempt.sendEmail),
      includeSecondReceiver: false,
    });
  } catch (error) {
    return {
      sentCount: 0,
      failedCount: 1,
      failures: [
        buildParcelNotificationFailure(
          arrival || attempt.sendSms ? 'sms' : 'email',
          'receiver',
          error instanceof Error && isHttpError(error)
            ? error.message
            : 'The call notification could not be sent. Check Notification Hub.',
        ),
      ],
    };
  }
}

export async function notifyBulkCallAttempts(
  user: AuthUser,
  saved: readonly { id: string; attempt: CallCenterAttempt }[],
) {
  const summary = { sentCount: 0, failedCount: 0, skippedCount: 0 };
  if (
    !saved.some(
      ({ attempt }) => attempt.arrivalAction === 'send_sms' || attempt.sendSms || attempt.sendEmail,
    )
  )
    return summary;

  for (let index = 0; index < saved.length; index += 4) {
    const results = await Promise.all(
      saved
        .slice(index, index + 4)
        .map(({ id, attempt }) => notifySavedCallAttempt(user, id, attempt)),
    );
    for (const result of results) {
      if (!result || result.sentCount + result.failedCount === 0) summary.skippedCount += 1;
      else {
        summary.sentCount += result.sentCount;
        summary.failedCount += result.failedCount;
      }
    }
  }
  return summary;
}

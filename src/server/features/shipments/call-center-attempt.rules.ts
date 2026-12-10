import { isNull, sql } from 'drizzle-orm';
import { ParcelStatus, parcels } from '@/db/schemas';
import type { CallAttemptInput, CallCenterAttempt } from '@/shared/shipments/call-center-attempt';
import { CALL_RESPONSE_MAX_LENGTH } from '@/shared/shipments/call-center-attempt';
import { BadRequest, Conflict } from '@/server/utils/http-error';

export function buildCallCenterAttempt(
  input: CallAttemptInput & { actorUserId: string },
  current: CallCenterAttempt | null,
  now: Date,
  canSetDisposition: boolean,
): CallCenterAttempt {
  if (current?.id !== input.expectedAttemptId) {
    throw Conflict('The last call has changed. Refresh the queue before recording another call.');
  }

  const { callResult, outcome, responseNote, arrivalAction, sendSms, sendEmail } = input;
  const note = responseNote?.trim() || null;
  if (!callResult) throw BadRequest('Select a call result');

  if (callResult === 'picked') {
    if (!note || note.length > CALL_RESPONSE_MAX_LENGTH)
      throw BadRequest(`Enter a customer response of 1 to ${CALL_RESPONSE_MAX_LENGTH} characters`);
    const allowedOutcomes = canSetDisposition
      ? ['pickup', 'delivery', 'follow_up']
      : ['keep_current', 'follow_up'];
    if (!outcome || !allowedOutcomes.includes(outcome))
      throw BadRequest('Select an available next action for this call');
    if (arrivalAction) throw BadRequest('Arrival SMS is for unanswered calls');
    if (!canSetDisposition && (sendSms || sendEmail))
      throw BadRequest('Notifications are unavailable after delivery routing');
  } else {
    if (outcome || responseNote !== undefined || sendSms || sendEmail)
      throw BadRequest(
        'Record a customer response and preference only when the call was picked up',
      );
    if (!arrivalAction || (!canSetDisposition && arrivalAction === 'send_sms'))
      throw BadRequest('Select an available follow-up action for this call');
  }

  return {
    id: crypto.randomUUID(),
    result: callResult,
    note,
    arrivalAction: arrivalAction ?? null,
    sendSms: callResult === 'picked' && Boolean(sendSms),
    sendEmail: callResult === 'picked' && Boolean(sendEmail),
    outcome: outcome ?? null,
    attemptedAt: now.toISOString(),
    actorUserId: input.actorUserId,
  };
}

export function callCenterAttemptMatches(expectedAttemptId?: string) {
  return expectedAttemptId
    ? sql`${parcels.callCenterAttempt}->>'id' = ${expectedAttemptId}`
    : isNull(parcels.callCenterAttempt);
}

export function callCenterAttemptNeedsFollowUp(attempt: CallCenterAttempt) {
  return attempt.result !== 'picked' || attempt.outcome === 'follow_up';
}

export function resolveCallDispositionStatus(attempt: CallCenterAttempt, currentStatus: number) {
  if (attempt.outcome === 'pickup') return ParcelStatus.AWAITING_PICKUP;
  if (attempt.outcome === 'delivery') return ParcelStatus.HOME_DELIVERY_REQUESTED;
  return currentStatus;
}

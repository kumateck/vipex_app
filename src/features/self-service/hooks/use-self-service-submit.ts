import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { SELF_SERVICE_TERMS_VERSION } from '@/shared/self-service/terms';
import {
  type SubmitSelfServiceDraftResponse,
  useSubmitSelfServiceDraftMutation,
  useSubmitSelfServiceGroupDraftMutation,
} from '../api/self-service-public.api';
import type {
  SelfServiceBookingFormValues,
  SelfServiceReceiverEntry,
} from '../types/self-service-form.types';
import {
  toDraftContact,
  toGroupReceivers,
  toParcelValueCedis,
} from '../utils/self-service-receiver-entry';

function getErrorMessage(error: unknown): string | null {
  if (!error || typeof error !== 'object' || !('data' in error)) return null;
  const data = (error as { data?: { error?: { message?: string } } }).data;
  return data?.error?.message ?? null;
}

function getErrorStatus(error: unknown): number | null {
  if (!error || typeof error !== 'object' || !('status' in error)) return null;
  const status = (error as { status?: unknown }).status;
  return typeof status === 'number' ? status : null;
}

/** Sends a single or multiple-receiver booking once and keeps the entered fields on failure. */
export function useSelfServiceSubmit(
  branchId: string,
  sessionToken: string,
  onSessionConsumed: (response: SubmitSelfServiceDraftResponse) => void,
  onSessionExpired: () => void,
) {
  const submitting = useRef(false);
  const [submission, setSubmission] = useState<SubmitSelfServiceDraftResponse | null>(null);
  const [quotaMessage, setQuotaMessage] = useState<string>();
  const [submitDraft, single] = useSubmitSelfServiceDraftMutation();
  const [submitGroupDraft, group] = useSubmitSelfServiceGroupDraftMutation();

  const run = async (request: () => Promise<SubmitSelfServiceDraftResponse>) => {
    if (submitting.current) return;
    submitting.current = true;
    setQuotaMessage(undefined);
    try {
      const response = await request();
      onSessionConsumed(response);
      setSubmission(response);
    } catch (error) {
      if (getErrorStatus(error) === 410) {
        onSessionExpired();
        return;
      }
      const message = getErrorMessage(error);
      if (getErrorStatus(error) === 429 && message) {
        setQuotaMessage(message);
        return;
      }
      // The form is untouched on failure, so the customer can retry without retyping.
      toast.error(message ?? 'Failed to submit your booking. Please try again.');
    } finally {
      submitting.current = false;
    }
  };

  const terms = { termsAccepted: true as const, termsVersion: SELF_SERVICE_TERMS_VERSION };

  const submitSingle = (values: SelfServiceBookingFormValues) =>
    run(() =>
      submitDraft({
        sessionToken,
        branchId,
        sender: toDraftContact(values.sender),
        receiver: toDraftContact(values.receiver),
        destinationBranchId: values.destinationBranchId,
        parcelContent: values.parcelContent.trim(),
        parcelValueCedis: toParcelValueCedis(values.parcelValue),
        ...terms,
      }).unwrap(),
    );

  const submitGroup = (values: SelfServiceBookingFormValues, entries: SelfServiceReceiverEntry[]) =>
    run(() =>
      submitGroupDraft({
        sessionToken,
        branchId,
        sender: toDraftContact(values.sender),
        receivers: toGroupReceivers(entries),
        ...terms,
      }).unwrap(),
    );

  return {
    submitSingle,
    submitGroup,
    isSubmitting: single.isLoading || group.isLoading,
    submission,
    quotaMessage,
    clearQuotaMessage: () => setQuotaMessage(undefined),
  };
}

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { SELF_SERVICE_MIN_GROUP_RECEIVERS } from '@/shared/self-service/limits';
import type { SubmitSelfServiceDraftResponse } from '../api/self-service-public.api';
import {
  createInitialSelfServiceFormValues,
  SELF_SERVICE_STAGE_FIELDS,
  SELF_SERVICE_STAGES,
  type SelfServiceBookingFormValues,
  type SelfServiceStage,
} from '../types/self-service-form.types';
import { getNextSelfServiceStage, getPreviousSelfServiceStage } from '../utils/self-service-flow';
import { useSelfServiceReceiverList } from './use-self-service-receiver-list';
import { useSelfServiceSubmit } from './use-self-service-submit';

export function useSelfServiceGuidedFlow(
  branchId: string,
  sessionToken: string,
  onSessionConsumed: (response: SubmitSelfServiceDraftResponse) => void,
  onSessionExpired: () => void,
) {
  const [stage, setStage] = useState<SelfServiceStage>('sender');
  const [direction, setDirection] = useState<1 | -1>(1);
  const form = useForm<SelfServiceBookingFormValues>({
    defaultValues: createInitialSelfServiceFormValues(),
    mode: 'onSubmit',
  });
  const receivers = useSelfServiceReceiverList(form);
  const submit = useSelfServiceSubmit(branchId, sessionToken, onSessionConsumed, onSessionExpired);
  const count = receivers.entries.length;

  const move = (target: SelfServiceStage, towards: 1 | -1) => {
    setDirection(towards);
    setStage(target);
  };

  const goNext = async () => {
    const fields = SELF_SERVICE_STAGE_FIELDS[stage];
    if (fields.length && !(await form.trigger(fields))) return;

    if (stage === 'review') return submit.submitSingle(form.getValues());
    if (stage === 'group-review') return submit.submitGroup(form.getValues(), receivers.entries);
    if (stage === 'receivers' && count < SELF_SERVICE_MIN_GROUP_RECEIVERS) {
      toast.error(`Add at least ${SELF_SERVICE_MIN_GROUP_RECEIVERS} receivers to continue.`);
      return;
    }
    if (stage === 'receiver-entry') receivers.save();
    move(getNextSelfServiceStage(stage, form.getValues('mode'), count), 1);
  };

  const goBack = () => {
    if (stage === 'receiver-entry') receivers.cancel();
    move(getPreviousSelfServiceStage(stage, count), -1);
  };

  /** Single review "Edit" links: only steps already passed on the single path. */
  const goToStage = (target: SelfServiceStage) => {
    const targetIndex = SELF_SERVICE_STAGES.indexOf(target as (typeof SELF_SERVICE_STAGES)[number]);
    const currentIndex = SELF_SERVICE_STAGES.indexOf(stage as (typeof SELF_SERVICE_STAGES)[number]);
    if (targetIndex < 0 || targetIndex > currentIndex) return;
    if (target === 'sender') submit.clearQuotaMessage();
    move(target, targetIndex < currentIndex ? -1 : 1);
  };

  const addReceiver = () => {
    receivers.startNew();
    move('receiver-entry', 1);
  };

  const editReceiver = (index: number) => {
    receivers.edit(index);
    move('receiver-entry', -1);
  };

  const editSender = () => {
    submit.clearQuotaMessage();
    move('sender', -1);
  };

  /** From the single review: keep this receiver as receiver 1 and add another. */
  const switchToMultiple = () => {
    receivers.adoptCurrent();
    form.setValue('mode', 'multiple');
    move('receiver-entry', 1);
  };

  /** From a one-receiver list: continue as a single booking with that receiver. */
  const switchToSingle = () => {
    if (!receivers.takeSingle()) return;
    form.setValue('mode', 'single');
    move('review', 1);
  };

  return {
    form,
    stage,
    direction,
    goNext,
    goBack,
    goToStage,
    receivers,
    addReceiver,
    editReceiver,
    editSender,
    switchToMultiple,
    switchToSingle,
    isSubmitting: submit.isSubmitting,
    submittedDraftId: submit.submission?.draftId,
    submission: submit.submission,
    quotaMessage: submit.quotaMessage,
  };
}

export type SelfServiceGuidedFlow = ReturnType<typeof useSelfServiceGuidedFlow>;

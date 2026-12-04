import {
  SELF_SERVICE_GROUP_STAGES,
  SELF_SERVICE_STAGES,
  type SelfServiceBookingFormValues,
  type SelfServiceStage,
} from '../types/self-service-form.types';

type Mode = SelfServiceBookingFormValues['mode'];

const NEXT: Partial<Record<SelfServiceStage, SelfServiceStage>> = {
  sender: 'choice',
  receiver: 'destination',
  destination: 'parcel',
  parcel: 'review',
  receivers: 'group-review',
  'receiver-entry': 'receivers',
};

const PREVIOUS: Partial<Record<SelfServiceStage, SelfServiceStage>> = {
  choice: 'sender',
  receiver: 'choice',
  destination: 'receiver',
  parcel: 'destination',
  review: 'parcel',
  receivers: 'choice',
  'group-review': 'receivers',
};

/** The step after `stage`; the choice step branches on the selected mode. */
export function getNextSelfServiceStage(
  stage: SelfServiceStage,
  mode: Mode,
  receiverCount: number,
): SelfServiceStage {
  if (stage === 'choice') {
    if (mode === 'multiple') return receiverCount > 0 ? 'receivers' : 'receiver-entry';
    return 'receiver';
  }
  return NEXT[stage] ?? stage;
}

/** The step Back returns to. Leaving an empty receiver list goes back to the choice. */
export function getPreviousSelfServiceStage(
  stage: SelfServiceStage,
  receiverCount: number,
): SelfServiceStage {
  if (stage === 'receiver-entry') return receiverCount > 0 ? 'receivers' : 'choice';
  return PREVIOUS[stage] ?? stage;
}

/** Progress bar steps and the current position for the chosen path. */
export function getSelfServiceProgress(stage: SelfServiceStage, mode: Mode) {
  const steps: readonly SelfServiceStage[] =
    mode === 'multiple' ? SELF_SERVICE_GROUP_STAGES : SELF_SERVICE_STAGES;
  const current = stage === 'receiver-entry' ? 'receivers' : stage;
  return { total: steps.length, position: Math.max(steps.indexOf(current), 0) + 1 };
}

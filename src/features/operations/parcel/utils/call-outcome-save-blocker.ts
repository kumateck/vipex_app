import type {
  ArrivalAction,
  CallDisposition,
  CallResult,
} from '@/shared/shipments/call-center-attempt';

export function getCallOutcomeSaveBlocker({
  mixedRouting,
  isBulk,
  confirmedSimilar,
  callResult,
  responseNote,
  outcome,
  arrivalAction,
  receiverReady,
}: {
  mixedRouting: boolean;
  isBulk: boolean;
  confirmedSimilar: boolean;
  callResult: CallResult | null;
  responseNote: string;
  outcome: CallDisposition | null;
  arrivalAction: ArrivalAction | null;
  receiverReady: boolean;
}) {
  if (mixedRouting) return 'Choose which parcel status to keep above.';
  if (!callResult) return 'Select a call result.';
  if (callResult === 'picked' && !responseNote.trim()) return 'Enter what the customer said.';
  if (!(callResult === 'picked' ? outcome : arrivalAction)) return 'Choose a next action.';
  if (!receiverReady) return 'Complete the new main receiver details.';
  if (isBulk && !confirmedSimilar)
    return 'Confirm that each call had the same result and next action.';
  return null;
}

import { isHandoverSignature, MAX_HANDOVER_SIGNATURE_LENGTH } from './handover-signature';
import type { ParcelHandoverNoteIndicator } from './parcel-handover-note';
import type { ReceiverHandoverDelegation } from './receiver-cashier-delegation';
import type { ParcelReceivingOffice } from './receiving-office';

export type ReceiverCashierSignature =
  | { source: 'touchscreen'; signatureImage: string }
  | { source: 'wacom'; signatureImage: string }
  | { source: 'topaz'; signatureImage: string; sigString: string };

export type PendingReceiverHandoverRow = ParcelHandoverNoteIndicator &
  ParcelReceivingOffice & {
    id: string;
    handoverId: string;
    trackingCode: string;
    bookingCode: string;
    callSender?: boolean;
    receiverName: string;
    receiverTelephone: string | null;
    parcelDetails: string;
    collectorName: string;
    associateName: string;
    requestedAt: string;
    signedAt: string | null;
    delegation?: ReceiverHandoverDelegation | null;
    receiverId: string;
  };

export type ReceiverHandoverWatchKey = { parcelId: string; handoverId?: string };
export const RECEIVER_HANDOVER_DIALOG_POLL_MS = 4_000;
export const RECEIVER_HANDOVER_LIST_POLL_MS = 7_500;
/**
 * While the branch WebSocket is connected, screens refresh on `receiver-handover.changed` and only
 * re-check this often, to catch changes that never produced a notice (other writers, expiry).
 */
export const RECEIVER_HANDOVER_PUSH_SAFETY_POLL_MS = 60_000;

export type ReceiverHandoverListQuery = Partial<ReceiverHandoverWatchKey> & {
  after?: string;
  search?: string;
  since?: string;
  /** `1` lets the server answer an unchanged `since` revision without re-reading the list. */
  ifChanged?: '1';
  /** `0` returns the current result without waiting for a future change. */
  wait?: '0';
};
export type ReceiverHandoverPage = {
  rows: PendingReceiverHandoverRow[];
  next: string | null;
  revision: string;
};
export type ReceiverHandoverUnchanged = { unchanged: true; revision: string };
export type ReceiverHandoverWatchResult = ReceiverHandoverPage | ReceiverHandoverUnchanged;

export function isReceiverCashierSignature(signature: ReceiverCashierSignature) {
  if (signature.source === 'touchscreen')
    return isHandoverSignature(signature.signatureImage, true);
  const png = signature.signatureImage;
  if (
    png.length > MAX_HANDOVER_SIGNATURE_LENGTH ||
    !/^data:image\/png;base64,iVBORw0KGgoAAAANSUhEUg[A-Za-z0-9+/]+={0,2}$/.test(png)
  )
    return false;
  if (signature.source === 'wacom') return true;
  return (
    signature.sigString.length <= MAX_HANDOVER_SIGNATURE_LENGTH &&
    /^(?:[0-9a-f]{2}){8,}$/i.test(signature.sigString)
  );
}

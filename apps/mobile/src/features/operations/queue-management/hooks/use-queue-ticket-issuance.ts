import { useRef, useState } from 'react';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { hapticSuccess } from '@mobile/lib/haptics';
import { notifyError, notifySuccess } from '@mobile/lib/notify';
import { useAuth } from '@mobile/providers/auth-provider';
import type { ParcelSearchRow } from '@mobile/types/parcels';
import type { TicketPreview } from '../dialogs';
import { issueQueueTicket, loadQueueParcelDetails } from '../services';
import { buildQueueShareMessages, isQueueDateToday } from '../utils';

type QueueDetails = Awaited<ReturnType<typeof loadQueueParcelDetails>>;
type PreviewInput = Omit<TicketPreview, 'message'> & { phone?: string | null };

export function useQueueTicketIssuance(input: {
  scope: string;
  branchName: string;
  companyName: string;
  allowed: boolean;
  onIssued: (parcel: ParcelSearchRow, details?: QueueDetails) => void;
}) {
  const { scope, branchName, companyName, allowed, onIssued } = input;
  const { withAuth } = useAuth();
  const pending = useRef(new Set<string>());
  const [issuingIds, setIssuingIds] = useState(new Set<string>());
  const [issued, setIssued] = useState(new Map<string, TicketPreview>());
  const [visible, setVisible] = useState<string>();

  function recordTicket(parcel: ParcelSearchRow, info: PreviewInput) {
    const messages = buildQueueShareMessages({
      queueCode: info.queueCode,
      bookingCode: parcel.bookingCode,
      receiverName: parcel.receiverName,
      receiverPhone: parcel.receiverPhone,
      branchName,
      companyName,
      pickupLocationName: info.locationName,
      pickupLocationPhone: info.phone,
    });
    const ticket = { ...info, message: messages.full };
    setIssued((previous) => new Map(previous).set(JSON.stringify([scope, parcel.id]), ticket));
  }

  async function issue(parcel: ParcelSearchRow) {
    if (!allowed || pending.current.has(parcel.id)) return;
    pending.current.add(parcel.id);
    setIssuingIds(new Set(pending.current));
    try {
      const response = await withAuth((token) => issueQueueTicket(token, parcel.id));
      if (response.queueCode) {
        recordTicket(parcel, {
          queueCode: response.queueCode,
          locationName: response.pickupLocationName ?? parcel.pickupLocationName,
          phone: response.pickupLocationPhone,
          smsStatus: response.smsStatus ?? (response.smsSent ? 'sent' : 'unknown'),
        });
      }
      notifySuccess(
        response.queueCode ? `Queue ticket ${response.queueCode} is ready.` : 'Ticket ready.',
      );
      void hapticSuccess();
      onIssued(parcel);
    } catch (error) {
      // A lost HTTP response can leave a committed ticket. Read back its current code.
      const latest = await withAuth((token) => loadQueueParcelDetails(token, parcel.id)).catch(
        () => null,
      );
      const saved = latest?.pickupQueue;
      if (saved && !saved.endedAt && isQueueDateToday(saved.queueDate, saved.queuedAt)) {
        recordTicket(parcel, {
          queueCode: saved.queueCode,
          locationName: latest?.parcel.pickupLocationName ?? parcel.pickupLocationName,
          smsStatus: 'unknown',
        });
        notifySuccess(`Queue ticket ${saved.queueCode} is ready.`);
        onIssued(parcel, latest ?? undefined);
      } else {
        notifyError(
          'Ticket could not be confirmed',
          getMobileErrorMessage(error, 'Refresh this parcel and try again.'),
        );
      }
    } finally {
      pending.current.delete(parcel.id);
      setIssuingIds(new Set(pending.current));
    }
  }

  function getTicket(parcelId: string) {
    return issued.get(JSON.stringify([scope, parcelId]));
  }

  return {
    issue,
    getTicket,
    isIssuing: (parcelId: string) => issuingIds.has(parcelId),
    showTicket: setVisible,
    ticket: visible ? getTicket(visible) : undefined,
    closeTicket: () => setVisible(undefined),
  };
}

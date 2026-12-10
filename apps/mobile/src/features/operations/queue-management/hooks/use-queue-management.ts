import { useRef, useState } from 'react';
import { Share } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { isOfficePickupStatus } from '@/shared/shipments/office-pickup';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { notifyError, notifySuccess } from '@mobile/lib/notify';
import {
  canCreateQueueTicket,
  canSearchParcelsForQueue,
  canViewQueueScreen,
  canViewReceiverQueueBoard,
  canViewSenderQueueBoard,
} from '@mobile/lib/permissions';
import { useAuth } from '@mobile/providers/auth-provider';
import type { ParcelSearchRow, PickupQueueCard } from '@mobile/types/parcels';
import { loadQueueParcelDetails } from '../services';
import { buildQueueShareMessages, isQueueDateToday, queueCardShareContext } from '../utils';
import { useQueueBoards } from './use-queue-boards';
import { useQueueParcelSearch } from './use-queue-parcel-search';
import { useQueueTicketIssuance } from './use-queue-ticket-issuance';

type QueueDetails = Awaited<ReturnType<typeof loadQueueParcelDetails>>;
type Selected = {
  scope: string;
  parcel: ParcelSearchRow;
  details?: QueueDetails;
  error?: string;
};

export function useQueueManagement() {
  const { session, withAuth } = useAuth();
  const user = session.user;
  const permissions = user?.permissions;
  const branchId = user?.branch?.id ?? user?.branchId;
  const companyId = user?.company?.id ?? user?.companyId;
  const branchName = user?.branch?.name ?? '-';
  const companyName = user?.company?.name ?? 'Vipex';
  const access = {
    canView: canViewQueueScreen(permissions),
    canIssueTicket: canCreateQueueTicket(permissions),
    canReadParcels: canSearchParcelsForQueue(permissions),
    canReadReceiverBoard: canViewReceiverQueueBoard(permissions),
    canReadSenderBoard: canViewSenderQueueBoard(permissions),
  };
  const boards = useQueueBoards({
    ...access,
    branchId,
    defaultLocationId: user?.location?.id ?? user?.locationId,
  });
  const search = useQueueParcelSearch({
    companyId,
    branchId,
    locationId: boards.locationId,
    allowed: access.canReadParcels,
  });
  const scope = JSON.stringify([
    companyId,
    branchId,
    boards.locationId,
    new Date().toISOString().slice(0, 10),
  ]);
  const [selected, setSelected] = useState<Selected>();
  const selectionId = useRef(0);
  const current = selected?.scope === scope ? selected : undefined;
  const selectedParcel = current?.parcel;
  const selectedDetails = current?.details;
  const liveTicket = selectedDetails?.pickupQueue;
  const alreadyQueued = Boolean(
    liveTicket &&
      !liveTicket.endedAt &&
      isQueueDateToday(liveTicket.queueDate, liveTicket.queuedAt),
  );
  const canIssueSelectedQueue = Boolean(
    selectedDetails &&
      isOfficePickupStatus(selectedDetails.parcel.status) &&
      selectedDetails.parcel.pickupQueueEnabled !== false &&
      !alreadyQueued,
  );

  async function selectParcel(parcel: ParcelSearchRow) {
    if (!access.canReadParcels) return;
    const id = ++selectionId.current;
    setSelected({ scope, parcel });
    try {
      const details = await withAuth((token) => loadQueueParcelDetails(token, parcel.id));
      if (selectionId.current === id) setSelected({ scope, parcel, details });
    } catch (error) {
      if (selectionId.current === id)
        setSelected({
          scope,
          parcel,
          error: getMobileErrorMessage(error, 'Could not load this parcel.'),
        });
    }
  }

  const issuance = useQueueTicketIssuance({
    scope,
    branchName,
    companyName,
    allowed: access.canIssueTicket,
    onIssued(parcel, details) {
      if (details) {
        setSelected((previous) =>
          previous?.scope === scope && previous.parcel.id === parcel.id
            ? { scope, parcel, details }
            : previous,
        );
      }
      void boards.refresh();
    },
  });

  async function shareQueueCard(card: PickupQueueCard) {
    const messages = buildQueueShareMessages({
      ...queueCardShareContext(card),
      branchName,
      companyName,
    });
    try {
      await Share.share({ message: messages.short });
    } catch {
      notifyError('Share failed', 'Could not share this ticket. Try copying its code.');
    }
  }

  return {
    access,
    branchName,
    boards,
    search,
    selectedParcel,
    selectedDetails,
    detailsError: current?.error,
    detailsLoading: Boolean(current && !current.details && !current.error),
    alreadyQueued,
    canIssueSelectedQueue,
    selectParcel,
    shareQueueCard,
    issuance,
    issueSelectedTicket: () =>
      selectedParcel && canIssueSelectedQueue && !issuance.getTicket(selectedParcel.id)
        ? issuance.issue(selectedParcel)
        : undefined,
    closeDetails: () => {
      selectionId.current += 1;
      setSelected(undefined);
    },
    copyQueueCode: (code: string) => {
      try {
        Clipboard.setString(code);
        notifySuccess('Queue code copied.');
      } catch {
        notifyError('Copy failed', 'Could not copy this queue code.');
      }
    },
  };
}

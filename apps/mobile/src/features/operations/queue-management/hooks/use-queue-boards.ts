import { useCallback, useEffect, useRef, useState } from 'react';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { usePickupQueueRefresh } from '@mobile/lib/use-pickup-queue-refresh';
import { useAuth } from '@mobile/providers/auth-provider';
import type { PickupQueueCard } from '@mobile/types/parcels';
import { loadPickupQueueLocations, loadQueueBoard } from '../services';

type Board = { cards: PickupQueueCard[]; loading: boolean; loaded: boolean; error: string | null };
type Location = { id: string; name: string };
type BoardState = { scope: string; day: string; receiver: Board; sender: Board };

const emptyBoard: Board = { cards: [], loading: false, loaded: false, error: null };

export function useQueueBoards(input: {
  branchId?: string | null;
  defaultLocationId?: string | null;
  canView: boolean;
  canReadReceiverBoard: boolean;
  canReadSenderBoard: boolean;
}) {
  const { branchId, defaultLocationId, canView, canReadReceiverBoard, canReadSenderBoard } = input;
  const { withAuth } = useAuth();
  const [locations, setLocations] = useState<{
    branchId: string;
    options?: Location[];
    error?: string;
  }>();
  const [selection, setSelection] = useState<{ branchId: string; id: string }>();
  const [boards, setBoards] = useState<BoardState>();
  const requestId = useRef(0);
  const locationOptions = locations?.branchId === branchId ? locations?.options : undefined;
  const locationChoice = selection?.branchId === branchId ? selection?.id : undefined;
  const defaultLocation =
    !locationOptions || locationOptions.some((location) => location.id === defaultLocationId)
      ? (defaultLocationId ?? 'all')
      : 'all';
  const locationValue = locationChoice ?? defaultLocation;
  const locationId = locationValue === 'all' ? undefined : locationValue;
  const scope = JSON.stringify([branchId, locationId]);
  const receiver = boards?.scope === scope ? boards.receiver : emptyBoard;
  const sender = boards?.scope === scope ? boards.sender : emptyBoard;

  useEffect(() => {
    if (!branchId || !canView) return;
    let active = true;
    void withAuth((token) => loadPickupQueueLocations(token, branchId)).then(
      (options) => {
        if (active) setLocations({ branchId, options });
      },
      (error: unknown) => {
        if (active)
          setLocations({
            branchId,
            error: getMobileErrorMessage(error, 'Could not load pickup locations.'),
          });
      },
    );
    return () => {
      active = false;
    };
  }, [branchId, canView, withAuth]);

  const refresh = useCallback(async () => {
    if (!branchId || (!canReadReceiverBoard && !canReadSenderBoard)) return;
    const current = ++requestId.current;
    const today = new Date().toISOString().slice(0, 10);
    setBoards((previous) => ({
      scope,
      receiver: {
        ...(previous?.scope === scope && previous.day === today ? previous.receiver : emptyBoard),
        loading: canReadReceiverBoard,
        error: null,
      },
      sender: {
        ...(previous?.scope === scope && previous.day === today ? previous.sender : emptyBoard),
        loading: canReadSenderBoard,
        error: null,
      },
      day: today,
    }));
    async function load(name: 'receiver' | 'sender', bucket: 'TP' | 'SP') {
      let cards: PickupQueueCard[] | undefined;
      let message: string | null = null;
      try {
        cards = await withAuth((token) => loadQueueBoard(token, branchId!, bucket, locationId));
      } catch (error) {
        message = getMobileErrorMessage(error, 'Could not load this queue. Try again.');
      }
      if (requestId.current !== current || today !== new Date().toISOString().slice(0, 10)) return;
      setBoards((previous) =>
        !previous || previous.scope !== scope
          ? previous
          : {
              ...previous,
              [name]: cards
                ? { cards, loading: false, loaded: true, error: null }
                : { ...previous[name], loading: false, error: message },
            },
      );
    }
    await Promise.all([
      canReadReceiverBoard ? load('receiver', 'TP') : undefined,
      canReadSenderBoard ? load('sender', 'SP') : undefined,
    ]);
  }, [branchId, canReadReceiverBoard, canReadSenderBoard, locationId, scope, withAuth]);

  const connected = usePickupQueueRefresh(refresh, canReadReceiverBoard || canReadSenderBoard);

  return {
    receiver,
    sender,
    refresh,
    connected,
    locationId,
    locationValue,
    locationOptions,
    locationError: locations?.branchId === branchId ? locations?.error : undefined,
    selectLocation: (id: string) => {
      if (branchId) setSelection({ branchId, id });
    },
  };
}

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type PropsWithChildren,
} from 'react';
import { AppState } from 'react-native';
import { canReceivePickupQueueUpdates } from '@/shared/shipments/pickup-queue-realtime';
import { useCommunicationSocket } from '@mobile/features/communication/use-communication-socket';
import { notifySuccess } from '@mobile/lib/notify';
import { useAuth } from '@mobile/providers/auth-provider';

type Subscribe = (listener: () => void) => () => void;
const noop = () => () => undefined;
const PickupQueueRealtime = createContext<{
  connected: boolean;
  subscribe: Subscribe;
  /** Receiver handover list changed on this branch (Receiver Signatures screen). */
  subscribeHandovers: Subscribe;
}>({
  connected: false,
  subscribe: noop,
  subscribeHandovers: noop,
});

function useListeners() {
  const listeners = useRef(new Set<() => void>());
  const subscribe = useCallback<Subscribe>((listener) => {
    const set = listeners.current;
    set.add(listener);
    return () => {
      set.delete(listener);
    };
  }, []);
  const emit = useCallback(() => {
    if (AppState.currentState !== 'active') return;
    for (const listener of listeners.current) listener();
  }, []);
  return { subscribe, emit };
}

export function PickupQueueRealtimeProvider({ children }: PropsWithChildren) {
  const { session } = useAuth();
  const enabled =
    Boolean(session.user?.branch?.id ?? session.user?.branchId) &&
    canReceivePickupQueueUpdates(session.user?.permissions);
  const { subscribe, emit: onPickupQueueChanged } = useListeners();
  const { subscribe: subscribeHandovers, emit: onReceiverHandoverChanged } = useListeners();
  const onShelfPickerAssigned = useCallback(() => {
    if (AppState.currentState === 'active')
      notifySuccess('A parcel was assigned to you.', 'Shelf Picker');
    onPickupQueueChanged();
  }, [onPickupQueueChanged]);
  const { isConnected } = useCommunicationSocket(enabled ? session.accessToken : null, {
    pickupQueue: true,
    onPickupQueueChanged,
    onShelfPickerAssigned,
    onReceiverHandoverChanged,
  });
  const value = useMemo(
    () => ({ connected: isConnected, subscribe, subscribeHandovers }),
    [isConnected, subscribe, subscribeHandovers],
  );
  return <PickupQueueRealtime.Provider value={value}>{children}</PickupQueueRealtime.Provider>;
}

export const usePickupQueueRealtime = () => useContext(PickupQueueRealtime);

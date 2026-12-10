import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';
import { View, StyleSheet } from 'react-native';
import { useCallController, type CallController } from '../hooks/use-call-controller';
import type { CallContext, CallSession, CallType } from '../types/call.types';
import { CallStage } from './call-stage';
import { IncomingCallScreen } from './incoming-call-screen';
import { MinimizedCallBar } from './minimized-call-bar';

type CallsApi = {
  inCall: boolean;
  activeCallId: string | null;
  startCall: (context: CallContext, callType: CallType) => Promise<void>;
  joinCall: (call: CallSession, context: CallContext) => Promise<void>;
  startConference: (userIds: string[], callType: CallType) => Promise<void>;
  /** Live call created and updated events; returns the unsubscribe function. */
  subscribe: (listener: (call: CallSession) => void) => () => void;
};

const CallsContext = createContext<CallsApi | null>(null);

/**
 * Owns calls for the whole app: it keeps the call alive while you move between screens, and
 * shows the ring, the call screen and the minimised bar on top of everything.
 */
export function CallProvider({ children }: PropsWithChildren) {
  const controller: CallController = useCallController();
  const { incoming } = controller;
  const activeCallId = controller.active?.call.id ?? null;
  const api = useMemo<CallsApi>(
    () => ({
      inCall: Boolean(activeCallId),
      activeCallId,
      startCall: controller.start,
      joinCall: controller.join,
      startConference: controller.startConference,
      subscribe: controller.subscribe,
    }),
    [
      activeCallId,
      controller.join,
      controller.start,
      controller.startConference,
      controller.subscribe,
    ],
  );
  return (
    <CallsContext.Provider value={api}>
      <View style={styles.fill}>
        {children}
        <MinimizedCallBar controller={controller} />
      </View>
      {incoming ? (
        <IncomingCallScreen
          incoming={incoming}
          onAnswer={(video) => {
            if (incoming.context) void controller.answer(incoming.call, incoming.context, video);
          }}
          onDecline={() =>
            void controller.decline(incoming.call, Boolean(incoming.context?.isGroup))
          }
        />
      ) : null}
      <CallStage controller={controller} />
    </CallsContext.Provider>
  );
}

export function useCalls() {
  const value = useContext(CallsContext);
  if (!value) throw new Error('useCalls must be used within CallProvider');
  return value;
}

const styles = StyleSheet.create({ fill: { flex: 1 } });

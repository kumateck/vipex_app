import { lazy, Suspense, useEffect } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import { useCommunicationModules } from '../../hooks/use-communication-modules';
import { useIncomingCall } from '../hooks/use-incoming-call';
import { useCallWorkspaceStore } from '../store/call-workspace-store';
import { IncomingCallCard } from './incoming-call-card';

const PersistentCallRoom = lazy(() =>
  import('../../components/communication-call-room').then((module) => ({
    default: module.CommunicationCallRoom,
  })),
);

/** Shell-level call host: incoming offers on any module, and the one live call room. */
export function CommunicationCallDock() {
  const userId = useAuthStore((state) => state.user?.id);
  const companyId = useAuthStore((state) => state.user?.company?.id);
  const { calls } = useCommunicationModules();
  return userId && calls ? <CallDock key={`${companyId}:${userId}`} userId={userId} /> : null;
}

function CallDock({ userId }: { userId: string }) {
  const active = useCallWorkspaceStore((state) => state.active);
  const minimized = useCallWorkspaceStore((state) => state.minimized);
  const minimize = useCallWorkspaceStore((state) => state.minimize);
  const close = useCallWorkspaceStore((state) => state.close);
  const incoming = useIncomingCall(userId);

  useEffect(() => () => close(), [close]);

  if (active)
    return (
      <Suspense fallback={null}>
        <PersistentCallRoom
          key={active.callId}
          callId={active.callId}
          autoJoin={active.autoJoin}
          answerKey={active.answerKey}
          withVideo={active.withVideo}
          minimized={minimized}
          onMinimize={minimize}
          onClose={close}
        />
      </Suspense>
    );
  if (!incoming.offer) return null;
  return (
    <IncomingCallCard
      key={incoming.offer.id}
      name={incoming.name}
      video={incoming.video}
      group={incoming.group}
      pending={incoming.pending}
      error={incoming.error}
      onAnswer={incoming.answer}
      onAnswerWithVideo={incoming.answerWithVideo}
      onDecline={incoming.decline}
    />
  );
}

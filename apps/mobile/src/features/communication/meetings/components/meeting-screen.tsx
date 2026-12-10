import { router } from '@mobile/navigation/router-compat';
import { useMeetingJoin } from '../hooks/use-meeting-join';
import { MeetingJoinStatus } from './meeting-join-status';
import { MeetingRoom } from './meeting-room';

/** `/communication/meet/[code]`: joins the meeting, then shows its room. */
export function MeetingScreen() {
  const join = useMeetingJoin();
  const back = () => router.back();
  if (join.state.phase === 'joined') {
    return <MeetingRoom meeting={join.state.meeting} onLeft={join.leave} />;
  }
  return (
    <MeetingJoinStatus
      title={join.title}
      state={join.state}
      onBack={back}
      onRetry={(askAgain) => void join.join(askAgain)}
    />
  );
}

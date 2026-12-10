import { useParams, useSearchParams } from 'react-router-dom';
import { useGetMeetingSummaryQuery } from '../services/meetings.api';
import { meetingLink } from '../utils/meeting-format';
import { useMeetingJoin } from './use-meeting-join';

/** Data for /meet/:code: the meeting summary, the join flow and the link to share. */
export function useMeetingJoinPage() {
  const { code = '' } = useParams<{ code: string }>();
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get('invite');
  const summary = useGetMeetingSummaryQuery({ code }, { skip: !code });
  const flow = useMeetingJoin(code, inviteToken);
  const shareLink = meetingLink(window.location.origin, code);
  return { code, summary, flow, shareLink };
}

import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useGetCallGuestLinkQuery,
  useShareCallGuestLinkMutation,
  useStopCallGuestLinkMutation,
} from '../../../call-workspace/services/call-guest-link.api';
import { meetingLink } from '../../../meetings/utils/meeting-format';

/** Share, copy and stop a group call's guest link (only while the popover is open). */
export function useCallGuestLink(callId: string, open: boolean) {
  const { data: link, isFetching } = useGetCallGuestLinkQuery({ callId }, { skip: !open });
  const [share, { isLoading: sharing }] = useShareCallGuestLinkMutation();
  const [stop, { isLoading: stopping }] = useStopCallGuestLinkMutation();
  const url = link ? meetingLink(window.location.origin, link.joinCode) : null;

  const run = async (action: () => Promise<unknown>, fallback: string) => {
    try {
      await action();
    } catch (error) {
      toast.error(getErrorMessage(error, '') || fallback);
    }
  };

  return {
    url,
    loading: isFetching && link === undefined,
    busy: sharing || stopping,
    share: () => run(() => share({ callId }).unwrap(), 'Could not create a guest link.'),
    stop: () => run(() => stop({ callId }).unwrap(), 'Could not stop the guest link.'),
  };
}

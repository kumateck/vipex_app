import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCreateMeetingMutation, useListMeetingsQuery } from '../services/meetings.api';
import { useMeetingLiveUpdates } from './use-meeting-live-updates';
import { meetingLink } from '../utils/meeting-format';
import { useCopyText } from './use-copy-text';

/** The Meetings list: upcoming or past, create, start an instant meeting, copy links. */
export function useMeetingsPage() {
  const navigate = useNavigate();
  const copy = useCopyText();
  const [scope, setScope] = useState<'upcoming' | 'past'>('upcoming');
  const [formOpen, setFormOpen] = useState(false);
  const list = useListMeetingsQuery({ scope });
  useMeetingLiveUpdates();
  const [createMeeting, { isLoading: starting }] = useCreateMeetingMutation();

  const startNow = async () => {
    try {
      const meeting = await createMeeting({
        title: 'Instant meeting',
        description: null,
        callType: 'video',
        startsAt: null,
        durationMinutes: 60,
        allowGuests: true,
        inviteeUserIds: [],
        guests: [],
      }).unwrap();
      navigate(`/meet/${meeting.joinCode}`);
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Could not start a meeting.');
    }
  };

  return {
    scope,
    setScope,
    list,
    formOpen,
    setFormOpen,
    starting,
    startNow,
    copyLink: (joinCode: string) => copy(meetingLink(window.location.origin, joinCode)),
    openMeeting: (id: string) => navigate(`/communication/meetings/${id}`),
  };
}

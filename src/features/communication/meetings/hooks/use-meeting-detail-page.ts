import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useCloseMeetingMutation,
  useGetMeetingQuery,
  useUpdateMeetingMutation,
} from '../services/meetings.api';
import { useMeetingLiveUpdates } from './use-meeting-live-updates';
import { meetingLink } from '../utils/meeting-format';
import { useCopyText } from './use-copy-text';

/** One meeting: link, people, edit, invite, remove, cancel or end. */
export function useMeetingDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const copy = useCopyText();
  const query = useGetMeetingQuery({ id }, { skip: !id });
  useMeetingLiveUpdates();
  const [updateMeeting, { isLoading: updating }] = useUpdateMeetingMutation();
  const [closeMeeting, { isLoading: closing }] = useCloseMeetingMutation();
  const [editOpen, setEditOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const meeting = query.data ?? null;
  const origin = window.location.origin;

  const removeInvitee = async (inviteeId: string) => {
    try {
      await updateMeeting({ id, body: { removeInviteeIds: [inviteeId] } }).unwrap();
      toast.success('Removed from the meeting');
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Could not remove this person.');
    }
  };

  const close = async (action: 'cancel' | 'end') => {
    try {
      await closeMeeting({ id, action }).unwrap();
      toast.success(action === 'cancel' ? 'Meeting cancelled' : 'Meeting ended');
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Could not update the meeting.');
    }
  };

  return {
    query,
    meeting,
    busy: updating || closing,
    editOpen,
    setEditOpen,
    inviteOpen,
    setInviteOpen,
    removeInvitee,
    close,
    join: () => meeting && navigate(`/meet/${meeting.joinCode}`),
    copyLink: () => meeting && copy(meetingLink(origin, meeting.joinCode)),
    copyGuestLink: (token: string) =>
      meeting && copy(meetingLink(origin, meeting.joinCode, token), 'Personal link copied'),
  };
}

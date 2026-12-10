import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useUpdateMeetingMutation } from '../services/meetings.api';
import { parseGuestList } from '../utils/meeting-format';

/** Adds colleagues and outside guests to an existing meeting. */
export function useMeetingInvite(meetingId: string, onDone: () => void) {
  const [userIds, setUserIds] = useState<string[]>([]);
  const [guestText, setGuestText] = useState('');
  const [updateMeeting, { isLoading }] = useUpdateMeetingMutation();
  const guests = parseGuestList(guestText);

  const submit = async () => {
    if (!userIds.length && !guests.length) return;
    try {
      await updateMeeting({
        id: meetingId,
        body: { addUserIds: userIds, addGuests: guests },
      }).unwrap();
      toast.success('Invitations added');
      setUserIds([]);
      setGuestText('');
      onDone();
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Could not add these people.');
    }
  };

  return { userIds, setUserIds, guestText, setGuestText, guests, saving: isLoading, submit };
}

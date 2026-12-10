import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCreateMeetingMutation, useUpdateMeetingMutation } from '../services/meetings.api';
import type { MeetingRecurrence } from '@/shared/meetings/recurrence';
import type { MeetingDetail } from '../types/meeting.types';
import { parseGuestList } from '../utils/meeting-format';

export type MeetingFormValues = {
  title: string;
  description: string;
  callType: 'audio' | 'video';
  timing: 'now' | 'scheduled';
  startsAt: Date | undefined;
  durationMinutes: number;
  allowGuests: boolean;
  recurrence: MeetingRecurrence;
  recurrenceUntil: Date | undefined;
  inviteeUserIds: string[];
  guestText: string;
};

/** End of the chosen day, so the last day of a series still counts. */
function endOfDay(date: Date) {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end;
}

function initialValues(meeting?: MeetingDetail | null): MeetingFormValues {
  return {
    title: meeting?.title ?? '',
    description: meeting?.description ?? '',
    callType: meeting?.callType === 'audio' ? 'audio' : 'video',
    timing: meeting && !meeting.startsAt ? 'now' : 'scheduled',
    startsAt: meeting?.startsAt ? new Date(meeting.startsAt) : undefined,
    durationMinutes: meeting?.durationMinutes ?? 60,
    allowGuests: meeting?.allowGuests ?? true,
    recurrence: meeting?.recurrence ?? 'none',
    recurrenceUntil: meeting?.recurrenceUntil ? new Date(meeting.recurrenceUntil) : undefined,
    inviteeUserIds: [],
    guestText: '',
  };
}

/** Create a meeting, or edit an existing one's details (people are managed separately). */
export function useMeetingForm(input: {
  meeting?: MeetingDetail | null;
  onSaved: (meeting: MeetingDetail) => void;
}) {
  const [values, setValues] = useState(() => initialValues(input.meeting));
  const [createMeeting, { isLoading: creating }] = useCreateMeetingMutation();
  const [updateMeeting, { isLoading: updating }] = useUpdateMeetingMutation();
  const editing = Boolean(input.meeting);
  const guests = parseGuestList(values.guestText);

  const set = <K extends keyof MeetingFormValues>(key: K, value: MeetingFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  // Only a scheduled meeting can repeat.
  const repeats = values.timing === 'scheduled' && values.recurrence !== 'none';
  const problem = !values.title.trim()
    ? 'Enter a title'
    : values.timing === 'scheduled' && !values.startsAt
      ? 'Choose when the meeting starts'
      : guests.length && !values.allowGuests
        ? 'Turn on outside guests to invite people without an account'
        : repeats &&
            values.recurrenceUntil &&
            values.startsAt &&
            endOfDay(values.recurrenceUntil) < values.startsAt
          ? 'The repeat end date must be on or after the first meeting'
          : null;

  const submit = async () => {
    if (problem) return;
    const startsAt = values.timing === 'now' ? null : (values.startsAt?.toISOString() ?? null);
    const details = {
      title: values.title.trim(),
      description: values.description.trim() || null,
      startsAt,
      durationMinutes: values.durationMinutes,
      allowGuests: values.allowGuests,
      recurrence: repeats ? values.recurrence : ('none' as const),
      recurrenceUntil:
        repeats && values.recurrenceUntil ? endOfDay(values.recurrenceUntil).toISOString() : null,
    };
    try {
      const saved = input.meeting
        ? await updateMeeting({ id: input.meeting.id, body: details }).unwrap()
        : await createMeeting({
            ...details,
            callType: values.callType,
            inviteeUserIds: values.inviteeUserIds,
            guests,
          }).unwrap();
      toast.success(editing ? 'Meeting updated' : 'Meeting created');
      input.onSaved(saved);
    } catch (error) {
      toast.error(getErrorMessage(error, '') || 'Could not save the meeting.');
    }
  };

  return {
    values,
    set,
    guests,
    editing,
    problem,
    saving: creating || updating,
    submit,
    reset: () => setValues(initialValues(input.meeting)),
  };
}

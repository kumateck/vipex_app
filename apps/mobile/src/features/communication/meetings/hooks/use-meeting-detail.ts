import { useCallback, useEffect, useState } from 'react';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { notifyError, notifySuccess } from '@mobile/lib/notify';
import { router, useLocalSearchParams } from '@mobile/navigation/router-compat';
import { useAuth } from '@mobile/providers/auth-provider';
import { closeMeeting, getMeeting } from '../services/meetings-api';
import type { MeetingDetail } from '../types/meeting.types';
import { useMeetingEvents } from './use-meeting-events';

/** One meeting: details, invitees, Join, and Cancel or End for the host. */
export function useMeetingDetail() {
  const { withAuth } = useAuth();
  const params = useLocalSearchParams<{ meetingId?: string }>();
  const meetingId = typeof params.meetingId === 'string' ? params.meetingId.trim() : '';
  const [meeting, setMeeting] = useState<MeetingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);

  const load = useCallback(async () => {
    if (!meetingId) return;
    setLoading(true);
    try {
      setMeeting(await withAuth((token) => getMeeting(token, meetingId)));
      setError(null);
    } catch (cause) {
      setError(getMobileErrorMessage(cause, '') || 'This meeting did not load.');
    } finally {
      setLoading(false);
    }
  }, [meetingId, withAuth]);

  useEffect(() => {
    void load();
  }, [load]);

  useMeetingEvents({ onUpdated: (id) => id === meetingId && void load() });

  const close = useCallback(
    async (action: 'cancel' | 'end') => {
      setClosing(true);
      try {
        setMeeting(await withAuth((token) => closeMeeting(token, meetingId, action)));
        notifySuccess(action === 'cancel' ? 'Meeting cancelled.' : 'Meeting ended.');
      } catch (cause) {
        notifyError('Meeting', getMobileErrorMessage(cause, '') || 'Could not update the meeting.');
      } finally {
        setClosing(false);
      }
    },
    [meetingId, withAuth],
  );

  const join = useCallback(() => {
    if (!meeting) return;
    router.push({
      pathname: '/communication/meet/[code]',
      params: { code: meeting.joinCode, title: meeting.title },
    } as never);
  }, [meeting]);

  return { meetingId, meeting, loading, error, closing, reload: load, close, join };
}

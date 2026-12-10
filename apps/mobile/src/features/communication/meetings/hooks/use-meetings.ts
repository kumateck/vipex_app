import { useCallback, useEffect, useRef, useState } from 'react';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { useAuth } from '@mobile/providers/auth-provider';
import { listMeetings } from '../services/meetings-api';
import type { Meeting, MeetingScope } from '../types/meeting.types';
import { useMeetingEvents } from './use-meeting-events';

/** Upcoming or past meetings you host or were invited to, kept current by meeting events. */
export function useMeetings() {
  const { withAuth } = useAuth();
  const [scope, setScope] = useState<MeetingScope>('upcoming');
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Only the newest request may fill the list (switching tabs quickly).
  const latest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    try {
      const list = await withAuth((token) => listMeetings(token, scope));
      if (request !== latest.current) return;
      setMeetings(list);
      setError(null);
    } catch (cause) {
      if (request !== latest.current) return;
      setError(getMobileErrorMessage(cause, '') || 'Meetings did not load.');
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [scope, withAuth]);

  useEffect(() => {
    setMeetings([]);
    void load();
  }, [load]);

  useMeetingEvents({ onUpdated: () => void load() });

  return { scope, setScope, meetings, loading, error, reload: load };
}

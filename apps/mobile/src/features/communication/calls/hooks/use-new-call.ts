import { useCallback, useEffect, useMemo, useState } from 'react';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { useAuth } from '@mobile/providers/auth-provider';
import { useCalls } from '../components/call-provider';
import { listConferenceInvitees } from '../services/call-api';
import type { CallType } from '../types/call.types';
import type { ConferenceInvitee } from '../types/conference.types';
import { conferenceHint, filterInvitees, toggleInvitee } from '../utils/conference';

/** New call: pick colleagues, voice or video, and ring them all together. */
export function useNewCall(visible: boolean, onStarted: () => void) {
  const { withAuth } = useAuth();
  const { inCall, startConference } = useCalls();
  const [invitees, setInvitees] = useState<ConferenceInvitee[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [callType, setCallType] = useState<CallType>('audio');
  const [starting, setStarting] = useState(false);

  const load = useCallback(() => {
    setError(null);
    void withAuth((token) => listConferenceInvitees(token))
      .then(setInvitees)
      .catch((cause: unknown) =>
        setError(getMobileErrorMessage(cause, '') || 'Could not load colleagues.'),
      );
  }, [withAuth]);

  useEffect(() => {
    if (!visible) return;
    setSelected([]);
    setSearch('');
    load();
  }, [load, visible]);

  const shown = useMemo(() => filterInvitees(invitees ?? [], search), [invitees, search]);
  const toggle = useCallback(
    (userId: string) => setSelected((prev) => toggleInvitee(prev, userId)),
    [],
  );

  const start = useCallback(async () => {
    if (!selected.length || inCall || starting) return;
    setStarting(true);
    onStarted();
    try {
      await startConference(selected, callType);
    } finally {
      setStarting(false);
    }
  }, [callType, inCall, onStarted, selected, startConference, starting]);

  return {
    loading: invitees === null && !error,
    error,
    retry: load,
    search,
    setSearch,
    shown,
    selected,
    toggle,
    callType,
    setCallType,
    hint: conferenceHint(selected.length, inCall),
    canStart: selected.length > 0 && !inCall && !starting,
    starting,
    start,
  };
}

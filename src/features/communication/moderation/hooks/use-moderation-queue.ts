import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useDismissMessageReportMutation,
  useListMessageReportsQuery,
  useRemoveReportedMessageMutation,
} from '../services/moderation.api';
import type { MessageReport } from '../types/moderation.types';

export type ModerationScope = 'open' | 'closed';

/** Reported-messages queue: list by scope, dismiss a report, or remove the message. */
export function useModerationQueue() {
  const [scope, setScope] = useState<ModerationScope>('open');
  const [removing, setRemoving] = useState<MessageReport | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const list = useListMessageReportsQuery({ scope });
  const [dismissReport] = useDismissMessageReportMutation();
  const [removeMessage] = useRemoveReportedMessageMutation();

  const dismiss = useCallback(
    async (report: MessageReport) => {
      setBusyId(report.id);
      try {
        await dismissReport({ id: report.id }).unwrap();
        toast.success('Report dismissed.');
      } catch (error) {
        toast.error(getErrorMessage(error, 'Could not dismiss the report.'));
      } finally {
        setBusyId(null);
      }
    },
    [dismissReport],
  );

  const confirmRemove = useCallback(async () => {
    if (!removing) return;
    const report = removing;
    setBusyId(report.id);
    try {
      await removeMessage({ id: report.id }).unwrap();
      toast.success('Message removed for everyone.');
      setRemoving(null);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not remove the message.'));
    } finally {
      setBusyId(null);
    }
  }, [removeMessage, removing]);

  return {
    scope,
    setScope,
    list,
    reports: list.data ?? [],
    busyId,
    removing,
    askRemove: setRemoving,
    cancelRemove: () => setRemoving(null),
    dismiss,
    confirmRemove,
  };
}

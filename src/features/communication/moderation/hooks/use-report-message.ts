import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useReportMessageMutation } from '../services/moderation.api';
import type { ReportReason } from '../types/moderation.types';

type Reportable = { id: string };

/** Report-message flow: which message is being reported, and sending the report. */
export function useReportMessage() {
  const [message, setMessage] = useState<Reportable | null>(null);
  const [reportMessage, { isLoading }] = useReportMessageMutation();

  const openReport = useCallback((target: Reportable) => setMessage(target), []);
  const closeReport = useCallback(() => setMessage(null), []);

  const submitReport = useCallback(
    async (reason: ReportReason, note: string) => {
      if (!message) return;
      try {
        await reportMessage({ messageId: message.id, reason, note: note.trim() || null }).unwrap();
        toast.success('Thanks. A moderator will review this message.');
        setMessage(null);
      } catch (error) {
        toast.error(getErrorMessage(error, 'Could not report the message.'));
      }
    },
    [message, reportMessage],
  );

  return {
    message,
    isOpen: Boolean(message),
    isReporting: isLoading,
    openReport,
    closeReport,
    submitReport,
  };
}

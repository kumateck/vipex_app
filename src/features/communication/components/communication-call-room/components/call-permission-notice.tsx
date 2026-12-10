import { RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { CallMediaProblem } from '../../../call-workspace';

const RETRY_LABELS = {
  microphone: 'Retry call',
  camera: 'Retry camera',
  screen: 'Retry screen sharing',
} as const;

/** Blocked or failing microphone, camera or screen capture, with a retry. */
export function CallPermissionNotice({
  problem,
  onRetry,
  onDismiss,
}: {
  problem: CallMediaProblem;
  onRetry: () => void;
  onDismiss?: () => void;
}) {
  return (
    <div
      role="alert"
      className="border-status-danger/30 bg-status-danger-surface text-status-danger flex flex-wrap items-center gap-3 border-t px-4 py-3 text-sm"
    >
      <p className="min-w-0 flex-1 basis-64">{problem.message}</p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="size-4" aria-hidden="true" />
          {RETRY_LABELS[problem.device]}
        </Button>
        {onDismiss ? (
          <Button variant="ghost" size="icon-sm" aria-label="Dismiss notice" onClick={onDismiss}>
            <X className="size-4" aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}

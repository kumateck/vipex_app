import { RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CallAvatar, callPhaseLabel, type CallPhase } from '../../../call-workspace';

/**
 * Full-stage state while nobody can be shown: loading, not joined, connecting, ringing,
 * or the call being unavailable (start rejected, answered elsewhere, expired).
 */
export function CallStatusOverlay({
  phase,
  name,
  message,
  onRetry,
  onClose,
}: {
  phase: CallPhase;
  name: string;
  message: string | null;
  onRetry?: () => void;
  onClose: () => void;
}) {
  return (
    <div className="bg-call-stage text-call-stage-foreground absolute inset-0 z-10 grid place-items-center p-6 text-center">
      <div className="flex max-w-md flex-col items-center gap-4">
        <CallAvatar
          name={name}
          className={
            phase === 'ringing' || phase === 'connecting'
              ? 'size-24 text-3xl motion-safe:animate-pulse'
              : 'size-24 text-3xl'
          }
        />
        <div className="space-y-1">
          <p className="text-xl font-semibold">{name}</p>
          <p className="text-sm opacity-80">{callPhaseLabel(phase)}</p>
        </div>
        {message ? (
          <p className="bg-status-danger-surface text-status-danger rounded-md px-3 py-2 text-sm">
            {message}
          </p>
        ) : null}
        {phase === 'unavailable' ? (
          <div className="flex gap-2">
            {onRetry ? (
              <Button variant="secondary" onClick={onRetry}>
                <RefreshCw className="size-4" aria-hidden="true" />
                Try again
              </Button>
            ) : null}
            <Button variant="secondary" onClick={onClose}>
              <X className="size-4" aria-hidden="true" />
              Close
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

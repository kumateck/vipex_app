import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';

/**
 * In-page error for a failed load, with Retry. The API layer also shows a toast; this keeps the
 * page from looking like an empty list. Pass the RTK Query `error` as is.
 */
export function PageError({
  title = 'This page could not be loaded',
  error,
  onRetry,
}: {
  title?: string;
  error: unknown;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="border-status-danger/40 bg-status-danger-surface flex flex-wrap items-start gap-3 rounded-lg border p-card"
    >
      <TriangleAlert aria-hidden="true" className="text-status-danger mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-status-danger font-medium">{title}</p>
        <p className="text-muted-foreground text-sm">
          {getErrorMessage(error, 'Please try again.')}
        </p>
      </div>
      {onRetry ? (
        <Button type="button" size="sm" variant="outline" onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  );
}

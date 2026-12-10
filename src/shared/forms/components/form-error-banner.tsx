import { TriangleAlert, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** The server's reason a save failed, above the form sections. */
export function FormErrorBanner({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss?: () => void;
}) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="border-status-danger/40 bg-status-danger-surface flex items-start gap-3 rounded-lg border p-card"
    >
      <TriangleAlert aria-hidden="true" className="text-status-danger mt-0.5 size-4 shrink-0" />
      <p className="text-status-danger min-w-0 flex-1 text-sm font-medium">{message}</p>
      {onDismiss ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="-my-1 size-7"
          aria-label="Dismiss error"
          onClick={onDismiss}
        >
          <X className="size-4" />
        </Button>
      ) : null}
    </div>
  );
}

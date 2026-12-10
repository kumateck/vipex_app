import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ListPage } from '@/shared/layout';
import { RemoveReportedMessageDialog } from '../../dialogs/remove-reported-message-dialog';
import { useModerationQueue, type ModerationScope } from '../../hooks/use-moderation-queue';
import { ReportRow } from './report-row';

/** /communication/moderation — reported chat messages for people who can moderate. */
export function ModerationPage() {
  const queue = useModerationQueue();

  return (
    <ListPage
      title="Reported messages"
      description="Messages colleagues reported. Dismiss a report, or remove the message for everyone."
      error={queue.list.error}
      onRetry={queue.list.refetch}
      aboveTable={
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={queue.scope}
          onValueChange={(next) => next && queue.setScope(next as ModerationScope)}
          aria-label="Show reports"
        >
          <ToggleGroupItem value="open">Open</ToggleGroupItem>
          <ToggleGroupItem value="closed">Reviewed</ToggleGroupItem>
        </ToggleGroup>
      }
    >
      <ul className="bg-card border-surface-border divide-border divide-y rounded-xl border">
        {queue.list.isLoading ? (
          <li className="text-muted-foreground px-4 py-6 text-center text-sm">Loading reports…</li>
        ) : queue.reports.length ? (
          queue.reports.map((report) => (
            <ReportRow
              key={report.id}
              report={report}
              busy={queue.busyId === report.id}
              onDismiss={(item) => void queue.dismiss(item)}
              onRemove={queue.askRemove}
            />
          ))
        ) : (
          <li className="text-muted-foreground px-4 py-6 text-center text-sm">
            {queue.scope === 'open' ? 'No open reports.' : 'No reviewed reports yet.'}
          </li>
        )}
      </ul>
      {queue.removing ? (
        <RemoveReportedMessageDialog
          senderName={queue.removing.senderName}
          isRemoving={queue.busyId === queue.removing.id}
          onCancel={queue.cancelRemove}
          onConfirm={() => void queue.confirmRemove()}
        />
      ) : null}
    </ListPage>
  );
}

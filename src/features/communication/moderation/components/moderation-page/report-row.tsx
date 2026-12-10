import { memo } from 'react';
import { Flag, MessageSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { MessageReport } from '../../types/moderation.types';
import { reportedContent, reportOutcome, reportTime } from '../../utils/report-format';
import { reportReasonLabel } from '../../utils/report-reasons';

type Props = {
  report: MessageReport;
  busy: boolean;
  onDismiss: (report: MessageReport) => void;
  onRemove: (report: MessageReport) => void;
};

/** One report: the reported text, who sent and reported it, the reason and the actions. */
export const ReportRow = memo(function ReportRow({ report, busy, onDismiss, onRemove }: Props) {
  const open = report.status === 'open';
  return (
    <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start">
      <span className="bg-destructive/10 text-destructive flex size-10 shrink-0 items-center justify-center rounded-full">
        <Flag className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={open ? 'destructive' : 'secondary'}>
            {reportReasonLabel(report.reason)}
          </Badge>
          <span className="text-muted-foreground text-xs">
            Reported by {report.reporterName ?? 'a colleague'} · {reportTime(report.createdAt)}
          </span>
        </div>
        <blockquote className="bg-muted/50 rounded-lg px-3 py-2 text-sm break-words whitespace-pre-wrap">
          {reportedContent(report)}
        </blockquote>
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span>From {report.senderName ?? 'a removed user'}</span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="size-3.5" aria-hidden="true" />
            {report.threadTitle ??
              (report.threadType === 'direct' ? 'Direct chat' : 'Conversation')}
          </span>
          {report.messageSentAt ? <span>Sent {reportTime(report.messageSentAt)}</span> : null}
        </p>
        {report.note ? <p className="text-sm">“{report.note}”</p> : null}
        {!open ? (
          <p className="text-muted-foreground text-xs">
            {reportOutcome(report.status)}
            {report.reviewedByName ? ` by ${report.reviewedByName}` : ''}
            {report.reviewedAt ? ` · ${reportTime(report.reviewedAt)}` : ''}
          </p>
        ) : null}
      </div>
      {open ? (
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" disabled={busy} onClick={() => onDismiss(report)}>
            Dismiss
          </Button>
          <Button variant="destructive" size="sm" disabled={busy} onClick={() => onRemove(report)}>
            Remove message
          </Button>
        </div>
      ) : null}
    </li>
  );
});

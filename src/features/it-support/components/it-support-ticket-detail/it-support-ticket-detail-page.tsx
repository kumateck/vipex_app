import { DetailPage, StatusBadge } from '@/shared/layout';
import { useItSupportTicketDetail } from '../../hooks/use-it-support-ticket-detail';
import { prettyValue, ticketStatusTone } from '../../utils/ticket-format';
import { TicketDetailsCard } from './ticket-details-card';
import { TicketTimelineCard } from './ticket-timeline-card';

const BACK = { to: '/it-support/tickets', label: 'Tickets' };

export function ItSupportTicketDetailPage() {
  const page = useItSupportTicketDetail();
  const { ticket } = page;

  if (!page.id) return <DetailPage title="Ticket not found" back={BACK} />;

  return (
    <DetailPage
      title={ticket?.subject ?? 'IT support ticket'}
      description={ticket ? prettyValue(ticket.category) : undefined}
      back={BACK}
      status={
        ticket ? (
          <StatusBadge tone={ticketStatusTone(ticket.status)}>
            {prettyValue(ticket.status)}
          </StatusBadge>
        ) : null
      }
      loading={page.loading || (!ticket && !page.error)}
      error={page.error}
      onRetry={page.retry}
      summary={
        ticket
          ? [
              { label: 'Priority', value: prettyValue(ticket.priority) },
              { label: 'Category', value: prettyValue(ticket.category) },
              { label: 'Assigned to', value: page.labels.assignedTo },
            ]
          : undefined
      }
    >
      {ticket ? (
        <div className="space-y-layout">
          <TicketDetailsCard
            ticket={ticket}
            branch={page.labels.branch}
            location={page.labels.location}
          />
          <TicketTimelineCard
            events={page.events}
            loading={page.eventsLoading}
            canAddComment={page.canAddComment}
            note={page.note}
            onNoteChange={page.setNote}
            onSubmit={() => void page.submitNote()}
            saving={page.isCreatingNote}
          />
        </div>
      ) : null}
    </DetailPage>
  );
}

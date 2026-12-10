import { memo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime } from '@/lib/dates';
import type { ItSupportTicket } from '../../api/it-support.api';
import { formatFileSize } from '../../utils/ticket-format';

function Item({
  label,
  children,
  wide,
}: {
  label: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={wide ? 'md:col-span-2' : undefined}>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

/** Description, place, dates and attachments of one ticket. */
export const TicketDetailsCard = memo(function TicketDetailsCard({
  ticket,
  branch,
  location,
}: {
  ticket: ItSupportTicket;
  branch: string;
  location: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Ticket Details</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3 md:grid-cols-2">
          <Item label="Description" wide>
            <span className="whitespace-pre-wrap">{ticket.description ?? '-'}</span>
          </Item>
          <Item label="Branch">{branch}</Item>
          <Item label="Location">{location}</Item>
          <Item label="Created">{ticket.createdAt ? formatDateTime(ticket.createdAt) : '-'}</Item>
          <Item label="Updated">{ticket.updatedAt ? formatDateTime(ticket.updatedAt) : '-'}</Item>
          <Item label="Attachments" wide>
            {ticket.attachments.length ? (
              <span className="block space-y-1">
                {ticket.attachments.map((attachment) => (
                  <a
                    key={attachment.id}
                    href={attachment.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-sm font-normal underline"
                  >
                    {attachment.fileName} ({formatFileSize(attachment.sizeBytes)})
                  </a>
                ))}
              </span>
            ) : (
              '-'
            )}
          </Item>
        </dl>
      </CardContent>
    </Card>
  );
});

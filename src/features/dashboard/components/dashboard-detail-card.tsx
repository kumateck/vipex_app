import { memo, type ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime } from '@/lib/dates';
import type { DashboardDetailRow } from '../types/dashboard.types';

function DetailCardFrame({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">{children}</CardContent>
    </Card>
  );
}

/** Card of label/value lines; with `empty`, an empty list shows that message instead. */
export const DashboardDetailCard = memo(function DashboardDetailCard({
  title,
  description,
  rows,
  empty,
}: {
  title: string;
  description: string;
  rows: readonly DashboardDetailRow[];
  empty?: string;
}) {
  return (
    <DetailCardFrame title={title} description={description}>
      {empty && !rows.length ? <div className="text-muted-foreground">{empty}</div> : null}
      {rows.map((row) => (
        <div key={row.label} className="flex justify-between gap-3">
          <span>{row.label}</span>
          <span className="tabular-nums">{row.value}</span>
        </div>
      ))}
    </DetailCardFrame>
  );
});

export interface DashboardEvent {
  id: string;
  title: string;
  message?: string | null;
  createdAt: string;
}

/** Card listing recent audit events, newest first as the API returns them. */
export const DashboardEventsCard = memo(function DashboardEventsCard({
  title,
  description,
  events,
  empty,
}: {
  title: string;
  description: string;
  events: readonly DashboardEvent[];
  empty: string;
}) {
  return (
    <DetailCardFrame title={title} description={description}>
      {!events.length ? <div className="text-muted-foreground">{empty}</div> : null}
      {events.map((event) => (
        <div key={event.id} className="rounded-md border p-2">
          <div className="font-medium">{event.title}</div>
          <div className="text-muted-foreground">{event.message ?? '-'}</div>
          <div className="text-muted-foreground text-xs">{formatDateTime(event.createdAt)}</div>
        </div>
      ))}
    </DetailCardFrame>
  );
});

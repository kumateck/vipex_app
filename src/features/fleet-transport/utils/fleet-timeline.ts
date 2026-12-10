/** A trip timeline entry as returned by the trip timeline endpoint. */
export interface FleetTimelineItem {
  kind: string;
  occurredAt: string;
  payload: unknown;
}

function statusUpdateLabel(value: number) {
  if (value === 0) return 'En Route';
  if (value === 1) return 'At Pickup';
  if (value === 2) return 'At Dropoff';
  if (value === 3) return 'Delayed';
  if (value === 4) return 'Stopped';
  return 'Status Updated';
}

export function inferTimelineLabel(item: { kind: string; payload: unknown }) {
  if (item.kind === 'trip_started') return 'Trip started';
  if (item.kind === 'trip_closed') return 'Trip closed';
  if (item.kind === 'check_event') {
    const payload = item.payload as
      | { eventType?: number; locationLabel?: string | null }
      | undefined;
    if (payload?.eventType === 0)
      return `Check-in${payload.locationLabel ? ` at ${payload.locationLabel}` : ''}`;
    if (payload?.eventType === 1)
      return `Check-out${payload.locationLabel ? ` at ${payload.locationLabel}` : ''}`;
    return 'Check event recorded';
  }
  if (item.kind === 'status_update') {
    const payload = item.payload as
      | { statusType?: number; locationLabel?: string | null }
      | undefined;
    return `${statusUpdateLabel(payload?.statusType ?? -1)}${payload?.locationLabel ? ` at ${payload.locationLabel}` : ''}`;
  }
  if (item.kind === 'load_assigned') return 'Load assigned';
  if (item.kind === 'load_loaded') return 'Load marked loaded';
  if (item.kind === 'load_unloaded') return 'Load marked unloaded';
  return item.kind;
}

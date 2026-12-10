import { Badge } from '@/components/ui/badge';
import { meetingStatusLabel } from '../utils/meeting-format';

const VARIANT: Record<string, 'default' | 'secondary' | 'outline'> = {
  live: 'default',
  scheduled: 'secondary',
};

export function MeetingStatusBadge({ status }: { status: string }) {
  return <Badge variant={VARIANT[status] ?? 'outline'}>{meetingStatusLabel(status)}</Badge>;
}

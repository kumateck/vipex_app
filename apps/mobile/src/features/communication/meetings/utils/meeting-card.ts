import { isMeetingRecurrence } from '@/shared/meetings/recurrence';
import { meetingWhenWithRepeat } from './meeting-format';

/** The meeting a meeting-invite card in a chat points to, from its metadata. */
export function meetingCardFrom(metadata: unknown) {
  const data = (metadata && typeof metadata === 'object' ? metadata : {}) as Record<
    string,
    unknown
  >;
  const meetingId = typeof data.meetingId === 'string' ? data.meetingId : '';
  if (!meetingId) return null;
  const startsAt = typeof data.startsAt === 'string' ? data.startsAt : null;
  const durationMinutes = typeof data.durationMinutes === 'number' ? data.durationMinutes : 60;
  return {
    meetingId,
    title: typeof data.title === 'string' && data.title.trim() ? data.title.trim() : 'Meeting',
    when: meetingWhenWithRepeat({
      startsAt,
      durationMinutes,
      recurrence: isMeetingRecurrence(data.recurrence) ? data.recurrence : 'none',
    }),
    isVideo: data.callType !== 'audio',
  };
}

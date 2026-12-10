import { describe, expect, it } from 'bun:test';
import {
  appendMeetingChat,
  decodeMeetingChat,
  encodeMeetingChat,
  MEETING_CHAT_KEEP,
  type MeetingChatMessage,
} from './meeting-chat';
import {
  isMeetingOpen,
  joinCodeFrom,
  joinResultText,
  meetingRepeatText,
  meetingStatusLabel,
  meetingStatusTone,
  meetingWhen,
  meetingWhenWithRepeat,
} from './meeting-format';
import { meetingCardFrom } from './meeting-card';

describe('meeting status', () => {
  it('uses the web words and tones', () => {
    expect(meetingStatusLabel('live')).toBe('In progress');
    expect(meetingStatusLabel('scheduled')).toBe('Scheduled');
    expect(meetingStatusTone('live')).toBe('success');
    expect(meetingStatusTone('cancelled')).toBe('danger');
    expect(isMeetingOpen('live')).toBe(true);
    expect(isMeetingOpen('ended')).toBe(false);
  });
});

describe('meeting time', () => {
  const meeting = { startsAt: '2026-12-07T09:00:00.000Z', durationMinutes: 60 };
  it('names instant meetings', () => {
    expect(meetingWhen({ startsAt: null, durationMinutes: 60 })).toBe('Instant meeting');
  });
  it('adds the repeat rule only for a series', () => {
    expect(meetingWhenWithRepeat({ ...meeting, recurrence: 'none' }, 'en-GB')).not.toContain(
      'Every',
    );
    const series = meetingWhenWithRepeat({ ...meeting, recurrence: 'weekly' }, 'en-GB');
    expect(series.startsWith('Next: ')).toBe(true);
    expect(series.endsWith('Every week on Monday')).toBe(true);
    expect(meetingRepeatText({ ...meeting, recurrence: 'weekdays' })).toBe(
      'Every weekday (Monday to Friday)',
    );
    expect(meetingRepeatText({ ...meeting, recurrence: 'none' })).toBeNull();
  });
});

describe('joinCodeFrom', () => {
  it('reads a code or a link', () => {
    expect(joinCodeFrom(' ABC-defg-h2k ')).toBe('abc-defg-h2k');
    expect(joinCodeFrom('https://app.example.test/meet/abc-defg-hjk?invite=x')).toBe(
      'abc-defg-hjk',
    );
    expect(joinCodeFrom('not a code')).toBeNull();
    expect(joinCodeFrom('')).toBeNull();
  });
});

describe('joinResultText', () => {
  it('explains each outcome', () => {
    expect(joinResultText({ status: 'waiting', requestKey: 'k' })).toContain('Waiting');
    expect(joinResultText({ status: 'declined' })).toBe('The host did not let you in.');
    expect(joinResultText({ status: 'ended' })).toBe('This meeting has ended.');
    expect(
      joinResultText({ status: 'not_started', opensAt: '2026-12-07T08:50:00.000Z' }, 'en-GB'),
    ).toStartWith('You can join from');
  });
});

describe('meeting chat', () => {
  it('round-trips a message and names the sender', () => {
    const payload = encodeMeetingChat({ id: 'm1', text: '  hello ', sentAt: 'now' });
    expect(decodeMeetingChat(payload, { identity: 'u1', name: 'Ama' })).toEqual({
      id: 'm1',
      senderId: 'u1',
      senderName: 'Ama',
      text: 'hello',
      sentAt: 'now',
      own: false,
    });
  });
  it('ignores other data and unnamed senders become Guest', () => {
    expect(decodeMeetingChat(new TextEncoder().encode('nope'), { identity: 'u' })).toBeNull();
    const payload = encodeMeetingChat({ id: 'm2', text: 'hi', sentAt: 'now' });
    expect(decodeMeetingChat(payload, { identity: 'g' })?.senderName).toBe('Guest');
  });
  it('keeps each message once and only the latest ones', () => {
    const message = (id: string): MeetingChatMessage => ({
      id,
      senderId: 'u',
      senderName: 'U',
      text: id,
      sentAt: '',
      own: false,
    });
    let list: MeetingChatMessage[] = [];
    for (let i = 0; i < MEETING_CHAT_KEEP + 5; i += 1)
      list = appendMeetingChat(list, message(`${i}`));
    expect(list).toHaveLength(MEETING_CHAT_KEEP);
    expect(list[0]?.id).toBe('5');
    expect(appendMeetingChat(list, message('6'))).toBe(list);
  });
});

describe('meetingCardFrom', () => {
  it('reads an invite card', () => {
    const card = meetingCardFrom({
      kind: 'meeting-invite',
      meetingId: 'm1',
      title: 'Weekly sync',
      startsAt: '2026-12-07T09:00:00.000Z',
      durationMinutes: 30,
      recurrence: 'weekly',
      callType: 'audio',
    });
    expect(card?.meetingId).toBe('m1');
    expect(card?.title).toBe('Weekly sync');
    expect(card?.when.endsWith('Every week on Monday')).toBe(true);
    expect(card?.isVideo).toBe(false);
  });
  it('is null without a meeting', () => {
    expect(meetingCardFrom(null)).toBeNull();
    expect(meetingCardFrom({ title: 'x' })).toBeNull();
  });
});

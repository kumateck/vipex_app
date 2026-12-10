import { describe, expect, it } from 'bun:test';
import type { CommunicationThread } from '@mobile/types/communication';
import { directoryConversations, matchesSearch } from './directory-conversations';
import { directoryTime } from './directory-time';
import { messagePreview } from './message-preview';

const ME = 'me';
const thread = (
  id: string,
  type: string,
  at: string,
  extra: Partial<CommunicationThread> = {},
): CommunicationThread => ({
  id,
  threadType: type,
  title: type === 'group' ? 'Dispatch' : null,
  lastMessageAt: at,
  ...extra,
});

describe('messagePreview', () => {
  it('labels own, group, media and deleted messages', () => {
    const base = {
      senderUserId: 'a',
      messageType: 'text',
      preview: 'Hi',
      deleted: false,
      createdAt: '',
    };
    expect(
      messagePreview({ ...base, senderUserId: ME }, { currentUserId: ME, isGroup: false }),
    ).toBe('You: Hi');
    expect(
      messagePreview(base, { currentUserId: ME, senderName: 'Ama Mensah', isGroup: true }),
    ).toBe('Ama: Hi');
    expect(
      messagePreview(
        { ...base, preview: null, messageType: 'image' },
        { currentUserId: ME, isGroup: false },
      ),
    ).toBe('Photo');
    expect(messagePreview({ ...base, deleted: true }, { currentUserId: ME, isGroup: false })).toBe(
      'This message was deleted',
    );
    expect(messagePreview(null, { currentUserId: ME, isGroup: false })).toBe('');
  });
});

describe('directoryTime', () => {
  const now = new Date(2026, 11, 7, 15, 0);
  it('uses time today, Yesterday, weekday and date', () => {
    expect(directoryTime(new Date(2026, 11, 6, 9).toISOString(), now)).toBe('Yesterday');
    expect(directoryTime(new Date(2026, 11, 7, 9, 5).toISOString(), now)).toMatch(/09.?05/);
    expect(directoryTime(null, now)).toBeNull();
    expect(directoryTime('bad', now)).toBeNull();
  });
});

describe('directoryConversations', () => {
  const entry = (id: string, t: CommunicationThread | null) => ({
    id,
    fullname: `Person ${id}`,
    roleName: 'Cashier',
    branchName: null,
    locationName: null,
    thread: t,
    requiresRequest: false,
    canRequest: false,
  });

  it('merges direct and group threads newest first, skips archived, carries unread and typing', () => {
    const rows = directoryConversations({
      chatEntries: [
        entry('a', thread('t1', 'direct', '2026-12-07T10:00:00Z')),
        entry('b', thread('t2', 'direct', '2026-12-07T12:00:00Z', { isArchived: true })),
        entry('c', null),
      ],
      groupThreads: [thread('g1', 'group', '2026-12-07T11:00:00Z')],
      unreadById: new Map([['t1', { unread: 3, mentions: 1 }]]),
      typingByThreadId: { g1: true },
      nameByUserId: new Map(),
      currentUserId: ME,
      now: new Date('2026-12-07T15:00:00Z'),
    });
    expect(rows.map((row) => row.key)).toEqual(['g1', 't1']);
    expect(rows[0]!.preview).toBe('typing…');
    expect(rows[1]!.unread).toBe(3);
    expect(rows[1]!.title).toBe('Person a');
  });

  it('searches title, role and preview', () => {
    const [row] = directoryConversations({
      chatEntries: [
        entry(
          'a',
          thread('t1', 'direct', '2026-12-07T10:00:00Z', { lastMessagePreview: 'Manifest ready' }),
        ),
      ],
      groupThreads: [],
      unreadById: new Map(),
      typingByThreadId: {},
      nameByUserId: new Map(),
      currentUserId: ME,
    });
    expect(matchesSearch(row!, 'manifest')).toBe(true);
    expect(matchesSearch(row!, 'cashier')).toBe(true);
    expect(matchesSearch(row!, 'zzz')).toBe(false);
    expect(matchesSearch(row!, '  ')).toBe(true);
  });
});

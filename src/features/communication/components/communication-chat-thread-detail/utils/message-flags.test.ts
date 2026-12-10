import { describe, expect, it } from 'bun:test';
import type { CommunicationMessage } from '../../../api/communication.api';
import { isMessageFlagged } from './communication-chat-thread-detail-message';

const message = (metadataJson: unknown) =>
  ({
    id: 'm1',
    threadId: 't1',
    senderUserId: 'a',
    messageType: 'text',
    body: 'hi',
    metadataJson,
    createdAt: null,
  }) as CommunicationMessage;

describe('isMessageFlagged', () => {
  it('treats a pin by any member as pinned in a group', () => {
    expect(
      isMessageFlagged(message({ pinnedByUserIds: ['other'] }), 'me', 'pinnedByUserIds', true),
    ).toBe(true);
    expect(isMessageFlagged(message({ pinnedByUserIds: [] }), 'me', 'pinnedByUserIds', true)).toBe(
      false,
    );
  });

  it('keeps direct-chat pins and all stars personal', () => {
    expect(
      isMessageFlagged(message({ pinnedByUserIds: ['other'] }), 'me', 'pinnedByUserIds', false),
    ).toBe(false);
    expect(
      isMessageFlagged(message({ starredByUserIds: ['other'] }), 'me', 'starredByUserIds', true),
    ).toBe(false);
    expect(
      isMessageFlagged(message({ starredByUserIds: ['me'] }), 'me', 'starredByUserIds', true),
    ).toBe(true);
  });
});

import { describe, expect, it } from 'bun:test';
import { toLastMessage } from './last-message.repository';

const at = new Date('2026-12-06T10:00:00Z');
const row = {
  senderUserId: 'u1',
  messageType: 'text',
  body: 'Hello',
  isDeleted: false,
  createdAt: at,
};

describe('toLastMessage', () => {
  it('collapses whitespace and trims long text to 120 characters', () => {
    expect(toLastMessage({ ...row, body: ' Route 4\n\n is short ' }).preview).toBe(
      'Route 4 is short',
    );
    expect(toLastMessage({ ...row, body: 'x'.repeat(300) }).preview).toHaveLength(120);
  });

  it('has no text for deleted messages and attachments', () => {
    expect(toLastMessage({ ...row, isDeleted: true })).toMatchObject({
      preview: null,
      deleted: true,
    });
    expect(toLastMessage({ ...row, messageType: 'image', body: null }).preview).toBeNull();
  });
});

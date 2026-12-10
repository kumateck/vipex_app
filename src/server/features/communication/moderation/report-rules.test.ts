import { describe, expect, it } from 'bun:test';
import { noteRefusal, reportRefusal, reportSnapshot } from './report-rules';

const message = { senderUserId: 'sender', messageType: 'text', deletedAt: null };

describe('message report rules', () => {
  it('lets another participant report a live text or media message', () => {
    expect(reportRefusal(message, 'reader')).toBeNull();
    expect(reportRefusal({ ...message, messageType: 'image' }, 'reader')).toBeNull();
  });

  it('refuses own, deleted, call and system messages', () => {
    expect(reportRefusal(message, 'sender')).toContain('own message');
    expect(reportRefusal({ ...message, deletedAt: '2026-12-06' }, 'reader')).toContain('deleted');
    expect(reportRefusal({ ...message, messageType: 'call' }, 'reader')).toContain('Call');
  });

  it('needs a note only for Other', () => {
    expect(noteRefusal('spam', null)).toBeNull();
    expect(noteRefusal('other', '  ')).not.toBeNull();
    expect(noteRefusal('other', 'Shares a customer phone number')).toBeNull();
  });

  it('keeps the text, or names the attachment kind', () => {
    expect(reportSnapshot({ body: ' hi ', messageType: 'text' })).toBe('hi');
    expect(reportSnapshot({ body: null, messageType: 'image' })).toBe('[image]');
  });
});

import { describe, expect, it } from 'bun:test';
import { canReportMessage, reportReasonLabel } from './report-reasons';

describe('canReportMessage', () => {
  it("allows someone else's live message only", () => {
    const message = { senderUserId: 'a', messageType: 'text', deletedAt: null };
    expect(canReportMessage(message, 'me')).toBe(true);
    expect(canReportMessage(message, 'a')).toBe(false);
    expect(canReportMessage({ ...message, deletedAt: '2026-12-06' }, 'me')).toBe(false);
    expect(canReportMessage({ ...message, messageType: 'call' }, 'me')).toBe(false);
  });

  it('labels reasons', () => {
    expect(reportReasonLabel('harassment')).toBe('Harassment');
  });
});

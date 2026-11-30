import { describe, expect, test } from 'bun:test';
import { validateTicketAttachments } from './attachment-rules';

describe('complaint attachments', () => {
  test('accepts a photo and audio file on the same complaint', () => {
    expect(() =>
      validateTicketAttachments([
        { fileName: 'parcel.jpg', dataUrl: 'data:image/jpeg;base64,YWJj' },
        { fileName: 'recording.m4a', dataUrl: 'data:audio/mp4;base64,YWJj' },
      ]),
    ).not.toThrow();
  });

  test('rejects active document types, invalid base64, and oversized files', () => {
    expect(() =>
      validateTicketAttachments([
        { fileName: 'file.svg', dataUrl: 'data:image/svg+xml;base64,YWJj' },
      ]),
    ).toThrow();
    expect(() =>
      validateTicketAttachments([{ fileName: 'file.png', dataUrl: 'data:image/png;base64,Y-Wj' }]),
    ).toThrow();
    const data = Buffer.alloc(5 * 1024 * 1024 + 1).toString('base64');
    expect(() =>
      validateTicketAttachments([
        { fileName: 'file.png', dataUrl: `data:image/png;base64,${data}` },
      ]),
    ).toThrow('5 MB');
  });
});

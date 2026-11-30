import { Buffer } from 'node:buffer';
import { BadRequest } from '@/server/utils/http-error';

export const MAX_TICKET_ATTACHMENTS = 5;
export const MAX_TICKET_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const MAX_TICKET_TOTAL_BYTES = 12 * 1024 * 1024;
export const TICKET_ATTACHMENT_MODEL = 'customer-service-ticket';
export const PRIVATE_TICKET_OBJECT_PREFIX = 'customer-service-ticket-';

const mediaTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'audio/mpeg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/wav',
  'audio/webm',
  'audio/ogg',
]);

export type TicketAttachmentInput = { fileName: string; dataUrl: string };

function hasControlCharacters(value: string): boolean {
  for (const char of value) {
    const code = char.codePointAt(0)!;
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function validateTicketAttachments(items: TicketAttachmentInput[]) {
  if (items.length > MAX_TICKET_ATTACHMENTS) throw BadRequest('Choose up to five attachments');
  let totalBytes = 0;
  for (const { dataUrl, fileName } of items) {
    const match = /^data:([a-zA-Z0-9.+/-]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
    if (
      !fileName.trim() ||
      hasControlCharacters(fileName) ||
      !match ||
      !mediaTypes.has(match[1]!.toLowerCase()) ||
      match[2]!.length % 4 !== 0
    )
      throw BadRequest('Choose a supported audio file or photo');
    const bytes = Buffer.byteLength(match[2]!, 'base64');
    if (!bytes || bytes > MAX_TICKET_ATTACHMENT_BYTES)
      throw BadRequest('Each attachment must be 5 MB or smaller');
    totalBytes += bytes;
  }
  if (totalBytes > MAX_TICKET_TOTAL_BYTES) throw BadRequest('Attachments must total 12 MB or less');
}

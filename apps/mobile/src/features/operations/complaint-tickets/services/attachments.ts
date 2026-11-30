import { NativeModules } from 'react-native';

export type ComplaintAttachment = {
  fileName: string;
  mimeType: string;
  base64: string;
  sizeBytes: number;
};

const byExtension: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
  m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
  aac: 'audio/aac',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  opus: 'audio/ogg',
  webm: 'audio/webm',
};

export async function selectComplaintAttachment(kind: 'audio' | 'image') {
  const picker = NativeModules.TicketAttachmentPicker as
    | {
        pick: (kind: string) => Promise<ComplaintAttachment | null>;
      }
    | undefined;
  if (!picker) throw new Error('Update the mobile app to add attachments.');
  const file = await picker.pick(kind);
  if (!file) return null;
  const mimeType =
    byExtension[file.fileName.split('.').at(-1)?.toLowerCase() ?? ''] ?? file.mimeType;
  if (!mimeType.startsWith(`${kind}/`) || file.sizeBytes <= 0)
    throw new Error('Choose a supported photo or audio file.');
  return { ...file, mimeType };
}

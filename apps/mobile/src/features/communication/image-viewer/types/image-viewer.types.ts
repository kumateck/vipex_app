/** One picture in a conversation's gallery. */
export type GalleryImage = {
  key: string;
  url: string;
  name: string;
  sizeBytes: number | null;
  senderName: string;
  sentAt: string | null;
  messageId: string;
};

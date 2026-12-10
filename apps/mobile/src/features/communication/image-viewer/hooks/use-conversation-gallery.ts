import { useMemo } from 'react';
import { resolveMediaUrl } from '@mobile/lib/resolve-media-url';
import type { CommunicationMessage, MobileUserOption } from '@mobile/types/communication';
import { galleryImages } from '../utils/gallery';

/** The conversation's pictures for the viewer, named after their senders. */
export function useConversationGallery(input: {
  messages: readonly CommunicationMessage[];
  usersById: ReadonlyMap<string, MobileUserOption>;
  isMine: (message: CommunicationMessage) => boolean;
}) {
  const { messages, usersById, isMine } = input;
  return useMemo(
    () =>
      galleryImages(
        messages,
        (message) =>
          isMine(message)
            ? 'You'
            : (usersById.get(message.senderUserId ?? '')?.fullname ?? 'Someone'),
        resolveMediaUrl,
      ),
    [isMine, messages, usersById],
  );
}

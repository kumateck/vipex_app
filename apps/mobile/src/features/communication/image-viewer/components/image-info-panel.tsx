import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@mobile/components/ui/v2';
import { formatFileSize } from '@mobile/features/communication/attachments/utils/attachment-message';
import type { GalleryImage } from '../types/image-viewer.types';

function sentText(iso: string | null) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const day = date.toLocaleDateString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return `${day}, ${time}`;
}

/** Who sent the picture, when, its file name and size. */
export const ImageInfoPanel = memo(function ImageInfoPanel({ image }: { image: GalleryImage }) {
  const sent = sentText(image.sentAt);
  const size = formatFileSize(image.sizeBytes);
  return (
    <View style={styles.panel} accessible accessibilityLiveRegion="polite">
      <AppText variant="headline" style={styles.text}>
        {image.senderName}
      </AppText>
      {sent ? (
        <AppText variant="footnote" style={styles.muted}>
          {sent}
        </AppText>
      ) : null}
      <AppText variant="footnote" style={styles.muted} numberOfLines={2}>
        {size ? `${image.name} · ${size}` : image.name}
      </AppText>
    </View>
  );
});

const styles = StyleSheet.create({
  panel: { gap: 2, paddingHorizontal: 20, paddingVertical: 14, backgroundColor: 'rgba(0,0,0,0.6)' },
  text: { color: '#FFFFFF' },
  muted: { color: 'rgba(255,255,255,0.75)' },
});

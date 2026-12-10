import { memo } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { notifyError } from '@mobile/lib/notify';
import { resolveMediaUrl } from '@mobile/lib/resolve-media-url';
import { useImageViewer } from '@mobile/features/communication/image-viewer/hooks/use-image-viewer';
import { VoiceNotePlayer } from '@mobile/features/communication/voice-notes/components/voice-note-player';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type { MessageAttachment } from '../types/attachment.types';
import { attachmentIcon } from '../utils/attachment-icon';
import { formatFileSize } from '../utils/attachment-message';

function open(url: string) {
  Linking.openURL(url).catch(() =>
    notifyError('Couldn’t open', 'No app on this phone can open it.'),
  );
}

/** Images as pictures, voice notes as players and other files as rows that open the file. */
export const MessageAttachments = memo(function MessageAttachments({
  attachments,
}: {
  attachments: MessageAttachment[];
}) {
  const { theme } = useAppearance();
  const viewer = useImageViewer();
  return (
    <View style={styles.list}>
      {attachments.map((raw, index) => {
        const item = { ...raw, url: resolveMediaUrl(raw.url) };
        return item.kind === 'audio' ? (
          <VoiceNotePlayer
            key={`${item.url}-${index}`}
            url={item.url}
            durationSec={item.durationSec}
          />
        ) : item.kind === 'image' ? (
          <Pressable
            key={`${item.url}-${index}`}
            accessibilityRole="imagebutton"
            accessibilityLabel={`Photo ${item.name}. Opens it full screen.`}
            onPress={() => (viewer ? viewer.open(item.url) : open(item.url))}
          >
            <Image
              source={{ uri: item.url }}
              style={[styles.image, { backgroundColor: theme.colors.cardMuted }]}
              resizeMode="cover"
            />
          </Pressable>
        ) : (
          <Pressable
            key={`${item.url}-${index}`}
            accessibilityRole="button"
            accessibilityLabel={`${item.name}. Opens it.`}
            onPress={() => open(item.url)}
            style={[styles.file, { backgroundColor: theme.colors.cardMuted }]}
          >
            <Ionicons name={attachmentIcon(item.kind)} size={22} color={theme.colors.primary} />
            <View style={styles.fileMeta}>
              <Text style={[styles.fileName, { color: theme.colors.text }]} numberOfLines={1}>
                {item.name}
              </Text>
              {formatFileSize(item.sizeBytes) ? (
                <Text style={[styles.fileSize, { color: theme.colors.textSubtle }]}>
                  {formatFileSize(item.sizeBytes)}
                </Text>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  list: { gap: mobileSpacing.xs },
  image: { width: 220, height: 220, borderRadius: mobileRadius.md },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: mobileSpacing.sm,
    borderRadius: mobileRadius.md,
    paddingHorizontal: mobileSpacing.md,
    minHeight: 52,
    minWidth: 200,
  },
  fileMeta: { flex: 1 },
  fileName: { ...mobileTextStyles.footnote, fontWeight: '600' },
  fileSize: { ...mobileTextStyles.caption1 },
});

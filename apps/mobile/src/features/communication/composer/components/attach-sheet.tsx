import { memo } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppText, BottomSheet, type IconName } from '@mobile/components/ui/v2';
import type { AttachmentSender } from '@mobile/features/communication/attachments';
import { useAppearance } from '@mobile/providers/appearance-provider';

/** Where to attach from: photos and videos, the camera, or files. */
export const AttachSheet = memo(function AttachSheet({
  visible,
  onClose,
  attachments,
}: {
  visible: boolean;
  onClose: () => void;
  attachments: AttachmentSender;
}) {
  const { theme } = useAppearance();
  const options: { label: string; hint: string; icon: IconName; run: () => Promise<void> }[] = [
    {
      label: 'Photos and videos',
      hint: 'Up to 10, 10 MB each',
      icon: 'images-outline',
      run: attachments.pickFromGallery,
    },
    { label: 'Camera', hint: 'Take a photo', icon: 'camera-outline', run: attachments.takePhoto },
    {
      label: 'File',
      hint: 'Documents and other files',
      icon: 'document-outline',
      run: attachments.pickDocuments,
    },
  ];
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Attach">
      {options.map((option) => (
        <Pressable
          key={option.label}
          accessibilityRole="button"
          accessibilityHint={option.hint}
          onPress={() => {
            onClose();
            void option.run();
          }}
          style={({ pressed }) => [
            styles.row,
            pressed && { backgroundColor: theme.colors.pressed },
          ]}
        >
          <Ionicons name={option.icon} size={24} color={theme.colors.primary} />
          <AppText variant="body" style={styles.label}>
            {option.label}
          </AppText>
          <AppText variant="caption1" tone="subtle">
            {option.hint}
          </AppText>
        </Pressable>
      ))}
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 20,
    minHeight: 56,
  },
  label: { flex: 1 },
});

import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type { AttachmentUpload } from '../types/attachment.types';
import { attachmentIcon } from '../utils/attachment-icon';

type Props = {
  uploads: AttachmentUpload[];
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
};

/** Files being sent from the composer, with progress; failed ones can be retried or removed. */
export const AttachmentUploadStrip = memo(function AttachmentUploadStrip({
  uploads,
  onRetry,
  onRemove,
}: Props) {
  const { theme } = useAppearance();
  if (!uploads.length) return null;
  return (
    <View style={[styles.wrap, { backgroundColor: theme.colors.card }]}>
      {uploads.map((item) => {
        const failed = item.state === 'failed';
        return (
          <View key={item.id} style={styles.row}>
            <Ionicons
              name={attachmentIcon(item.kind)}
              size={18}
              color={failed ? theme.colors.danger : theme.colors.textMuted}
            />
            <View style={styles.meta}>
              <Text style={[styles.name, { color: theme.colors.text }]} numberOfLines={1}>
                {item.name}
              </Text>
              {failed ? (
                <Text style={[styles.status, { color: theme.colors.danger }]}>Not sent</Text>
              ) : (
                <View style={[styles.track, { backgroundColor: theme.colors.cardMuted }]}>
                  <View
                    style={[
                      styles.bar,
                      {
                        backgroundColor: theme.colors.primary,
                        width: `${Math.max(4, item.progress)}%`,
                      },
                    ]}
                  />
                </View>
              )}
            </View>
            {failed ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Retry ${item.name}`}
                onPress={() => onRetry(item.id)}
                style={styles.action}
              >
                <Ionicons name="refresh" size={18} color={theme.colors.primary} />
              </Pressable>
            ) : null}
            {failed ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${item.name}`}
                onPress={() => onRemove(item.id)}
                style={styles.action}
              >
                <Ionicons name="close" size={18} color={theme.colors.textMuted} />
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { borderRadius: mobileRadius.md, padding: mobileSpacing.sm, gap: mobileSpacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: mobileSpacing.sm, minHeight: 44 },
  meta: { flex: 1, gap: 4 },
  name: { ...mobileTextStyles.footnote, fontWeight: '600' },
  status: { ...mobileTextStyles.caption1 },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  bar: { height: 4, borderRadius: 2 },
  action: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});

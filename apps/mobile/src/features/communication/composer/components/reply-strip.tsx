import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, IconButton } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';

/** "Replying to …" above the input, with the quoted text and a button to cancel the reply. */
export const ReplyStrip = memo(function ReplyStrip({
  sender,
  body,
  onCancel,
}: {
  sender: string;
  body: string;
  onCancel: () => void;
}) {
  const { theme } = useAppearance();
  return (
    <View
      style={[
        styles.strip,
        { backgroundColor: theme.colors.card, borderLeftColor: theme.colors.primary },
      ]}
      accessible
      accessibilityLabel={`Replying to ${sender}: ${body}`}
    >
      <View style={styles.text}>
        <AppText variant="caption1" tone="primary" weight="700" numberOfLines={1}>
          Replying to {sender}
        </AppText>
        <AppText variant="footnote" tone="subtle" numberOfLines={2}>
          {body}
        </AppText>
      </View>
      <IconButton icon="close" label="Cancel reply" size="sm" onPress={onCancel} />
    </View>
  );
});

const styles = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 3,
    borderRadius: 12,
    paddingLeft: 12,
    paddingVertical: 6,
  },
  text: { flex: 1, minWidth: 0 },
});

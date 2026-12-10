import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, IconButton } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';

type Props = {
  count: number;
  onCancel: () => void;
  onStar: () => void;
  onCopy: () => void;
  onForward: () => void;
};

/** Replaces the composer while messages are being selected. */
export const SelectionBar = memo(function SelectionBar(props: Props) {
  const { theme } = useAppearance();
  const none = props.count === 0;
  return (
    <View style={[styles.bar, { backgroundColor: theme.colors.card }]}>
      <IconButton icon="close" label="Cancel selection" onPress={props.onCancel} />
      <AppText variant="headline" style={styles.count} accessibilityLiveRegion="polite">
        {none ? 'Select messages' : `${props.count} selected`}
      </AppText>
      <IconButton icon="star-outline" label="Star" onPress={props.onStar} disabled={none} />
      <IconButton icon="copy-outline" label="Copy" onPress={props.onCopy} disabled={none} />
      <IconButton
        icon="arrow-redo-outline"
        label="Forward"
        onPress={props.onForward}
        disabled={none}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    paddingHorizontal: 4,
    minHeight: 52,
    gap: 4,
  },
  count: { flex: 1 },
});

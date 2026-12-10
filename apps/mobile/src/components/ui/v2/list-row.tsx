import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing } from '@mobile/theme/layout';
import { AppText } from './app-text';

type ListRowProps = {
  title: string;
  subtitle?: string | null;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Small text above the trailing slot (for example a time). */
  meta?: string | null;
  onPress?: () => void;
  onLongPress?: () => void;
  selected?: boolean;
  chevron?: boolean;
  /** Bold title and subtitle, for unread conversations. */
  emphasised?: boolean;
  accessibilityLabel?: string;
};

export const ListRow = memo(function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  meta,
  onPress,
  onLongPress,
  selected = false,
  chevron = false,
  emphasised = false,
  accessibilityLabel,
}: ListRowProps) {
  const { theme } = useAppearance();
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={!onPress && !onLongPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel ?? [title, subtitle, meta].filter(Boolean).join(', ')}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: selected
            ? theme.colors.selected
            : pressed
              ? theme.colors.pressed
              : 'transparent',
        },
      ]}
    >
      {leading}
      <View style={styles.body}>
        <View style={styles.line}>
          <AppText
            variant="headline"
            weight={emphasised ? '700' : '600'}
            numberOfLines={1}
            style={styles.flex}
          >
            {title}
          </AppText>
          {meta ? (
            <AppText
              variant="caption1"
              tone={emphasised ? 'primary' : 'subtle'}
              weight={emphasised ? '600' : '400'}
            >
              {meta}
            </AppText>
          ) : null}
        </View>
        {subtitle || trailing ? (
          <View style={styles.line}>
            <AppText
              variant="subhead"
              tone={emphasised ? 'default' : 'subtle'}
              numberOfLines={1}
              style={styles.flex}
            >
              {subtitle ?? ''}
            </AppText>
            {trailing}
          </View>
        ) : null}
      </View>
      {chevron ? (
        <Ionicons name="chevron-forward" size={18} color={theme.colors.textSubtle} />
      ) : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: mobileSpacing.md,
    paddingHorizontal: mobileSpacing.lg,
    paddingVertical: 10,
    minHeight: 64,
  },
  body: { flex: 1, gap: 2 },
  line: { flexDirection: 'row', alignItems: 'center', gap: mobileSpacing.sm },
  flex: { flex: 1 },
});

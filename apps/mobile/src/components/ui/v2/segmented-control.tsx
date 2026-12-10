import { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius } from '@mobile/theme/layout';
import { AppText } from './app-text';
import { CountBadge } from './badge';

export type Segment<T extends string> = { value: T; label: string; count?: number };

type SegmentedControlProps<T extends string> = {
  segments: readonly Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
};

function SegmentedControlInner<T extends string>({
  segments,
  value,
  onChange,
  label,
}: SegmentedControlProps<T>) {
  const { theme } = useAppearance();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.track}
      accessibilityRole="tablist"
      accessibilityLabel={label}
    >
      {segments.map((segment) => {
        const active = segment.value === value;
        return (
          <Pressable
            key={segment.value}
            onPress={() => onChange(segment.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={
              segment.count ? `${segment.label}, ${segment.count} unread` : segment.label
            }
            style={[
              styles.chip,
              {
                backgroundColor: active ? theme.colors.primary : theme.colors.cardMuted,
                borderColor: active ? theme.colors.primary : theme.colors.border,
              },
            ]}
          >
            <View style={styles.inner}>
              <AppText variant="footnote" weight="600" tone={active ? 'onPrimary' : 'default'}>
                {segment.label}
              </AppText>
              {segment.count && !active ? <CountBadge count={segment.count} /> : null}
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Horizontal chips for switching views (Dodo directory segments). */
export const SegmentedControl = memo(SegmentedControlInner) as typeof SegmentedControlInner;

const styles = StyleSheet.create({
  track: { gap: 8, paddingHorizontal: 16, paddingVertical: 4 },
  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: mobileRadius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
  },
  inner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});

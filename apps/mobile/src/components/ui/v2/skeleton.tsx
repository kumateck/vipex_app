import { memo, useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View, type DimensionValue } from 'react-native';
import { useAppearance } from '@mobile/providers/appearance-provider';

/** A pulsing placeholder block; holds still when Reduce Motion is on. */
export const Skeleton = memo(function Skeleton({
  width = '100%',
  height = 14,
  radius = 6,
}: {
  width?: DimensionValue;
  height?: number;
  radius?: number;
}) {
  const { theme } = useAppearance();
  const opacity = useRef(new Animated.Value(0.6)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (reduced || cancelled) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(opacity, { toValue: 1, duration: 650, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0.6, duration: 650, useNativeDriver: true }),
        ]),
      );
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [opacity]);
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width,
        height,
        borderRadius: radius,
        backgroundColor: theme.colors.cardMuted,
        opacity,
      }}
    />
  );
});

/** Placeholder rows for a list that is loading (avatar + two lines). */
export const SkeletonRows = memo(function SkeletonRows({ count = 6 }: { count?: number }) {
  return (
    <View accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.row}>
          <Skeleton width={44} height={44} radius={22} />
          <View style={styles.lines}>
            <Skeleton width="55%" />
            <Skeleton width="80%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  lines: { flex: 1, gap: 8 },
});

/** A card-shaped placeholder with a title bar and a few text lines. */
export const SkeletonCard = memo(function SkeletonCard({ lines = 3 }: { lines?: number }) {
  const { theme } = useAppearance();
  return (
    <View
      style={[
        cardStyles.card,
        { backgroundColor: theme.colors.card, borderColor: theme.colors.border },
      ]}
    >
      <Skeleton width="45%" height={18} />
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? '70%' : '100%'} />
      ))}
    </View>
  );
});

const cardStyles = StyleSheet.create({
  card: { borderRadius: 18, padding: 16, gap: 10, borderWidth: StyleSheet.hairlineWidth },
});

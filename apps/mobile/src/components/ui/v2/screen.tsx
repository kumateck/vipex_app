import { memo, type PropsWithChildren, type ReactNode } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing } from '@mobile/theme/layout';

type ScreenProps = PropsWithChildren<{
  /** A ScreenHeader (or nothing when the stack shows its own header). */
  header?: ReactNode;
  scrollable?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  keyboardShouldPersistTaps?: ScrollViewProps['keyboardShouldPersistTaps'];
  /** Pinned under the content, above the home indicator (for example a submit button). */
  footer?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}>;

/** A v2 page: optional header, padded content (scrolling by default) and an optional footer. */
export const Screen = memo(function Screen({
  header,
  scrollable = true,
  refreshing,
  onRefresh,
  keyboardShouldPersistTaps = 'handled',
  footer,
  contentStyle,
  children,
}: ScreenProps) {
  const { theme } = useAppearance();
  const insets = useSafeAreaInsets();
  const bottom = footer ? mobileSpacing.lg : mobileSpacing.xl + insets.bottom;
  const body = scrollable ? (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.content, { paddingBottom: bottom }, contentStyle]}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={Boolean(refreshing)}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, styles.content, { paddingBottom: bottom }, contentStyle]}>
      {children}
    </View>
  );
  return (
    // Without a ScreenHeader, the safe area view pads only where the status bar overlaps it,
    // so pages under a native stack header are not padded twice.
    <SafeAreaView
      edges={header ? [] : ['top']}
      style={[styles.flex, { backgroundColor: theme.colors.bg }]}
    >
      {header}
      {body}
      {footer ? (
        <View
          style={[
            styles.footer,
            {
              paddingBottom: Math.max(insets.bottom, mobileSpacing.md),
              backgroundColor: theme.colors.bgElevated,
              borderTopColor: theme.colors.border,
            },
          ]}
        >
          {footer}
        </View>
      ) : null}
    </SafeAreaView>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: mobileSpacing.lg,
    paddingTop: mobileSpacing.md,
    gap: mobileSpacing.md,
  },
  footer: {
    paddingHorizontal: mobileSpacing.lg,
    paddingTop: mobileSpacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: mobileSpacing.sm,
  },
});

import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileTextStyles } from '@mobile/theme/layout';

/** Shared header and tab bar styling for the bottom tabs (VIPEX v2, Dodo layout). */
export function useTabScreenOptions() {
  const { theme } = useAppearance();
  const insets = useSafeAreaInsets();
  return useMemo(
    () => ({
      headerStyle: { backgroundColor: theme.colors.bgElevated, elevation: 0, shadowOpacity: 0 },
      headerTitleStyle: { ...mobileTextStyles.headline, color: theme.colors.text },
      headerTintColor: theme.colors.text,
      headerShadowVisible: false,
      sceneStyle: { backgroundColor: theme.colors.bg },
      tabBarStyle: {
        backgroundColor: theme.colors.bgElevated,
        borderTopColor: theme.colors.border,
        borderTopWidth: StyleSheet.hairlineWidth,
        height: 62 + insets.bottom,
        paddingBottom: Math.max(insets.bottom, 8),
        paddingTop: 8,
        elevation: 0,
      },
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600' as const, marginTop: 2 },
      tabBarHideOnKeyboard: true,
      tabBarActiveTintColor: theme.colors.primary,
      tabBarInactiveTintColor: theme.colors.textSubtle,
    }),
    [insets.bottom, theme],
  );
}

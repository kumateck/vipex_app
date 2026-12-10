import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { AppText } from './app-text';
import { IconButton } from './button';

type ScreenHeaderProps = {
  title: string;
  subtitle?: string | null;
  onBack?: () => void;
  leading?: ReactNode;
  actions?: ReactNode;
  /** Large title for tab roots (Dodo "Workplace" header); compact for pushed screens. */
  large?: boolean;
  /** Set when the header is the first thing under the status bar. */
  safeTop?: boolean;
};

export const ScreenHeader = memo(function ScreenHeader({
  title,
  subtitle,
  onBack,
  leading,
  actions,
  large = false,
  safeTop = true,
}: ScreenHeaderProps) {
  const { theme } = useAppearance();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: (safeTop ? insets.top : 0) + 6,
          backgroundColor: theme.colors.bgElevated,
          borderBottomColor: theme.colors.border,
        },
      ]}
    >
      {onBack ? <IconButton icon="chevron-back" label="Back" onPress={onBack} /> : null}
      {leading}
      <View style={styles.body}>
        <AppText
          variant={large ? 'title1' : 'headline'}
          accessibilityRole="header"
          numberOfLines={1}
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption1" tone="subtle" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 56,
  },
  body: { flex: 1, paddingHorizontal: 8, gap: 1 },
  actions: { flexDirection: 'row', alignItems: 'center' },
});

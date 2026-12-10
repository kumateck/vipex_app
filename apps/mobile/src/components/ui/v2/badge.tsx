import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius } from '@mobile/theme/layout';
import { AppText } from './app-text';

/** Unread count pill; shows 99+ above 99 and nothing for 0. */
export const CountBadge = memo(function CountBadge({
  count,
  muted = false,
}: {
  count: number;
  muted?: boolean;
}) {
  const { theme } = useAppearance();
  if (count <= 0) return null;
  return (
    <View
      style={[
        styles.count,
        { backgroundColor: muted ? theme.colors.cardMuted : theme.chat.unreadBadge },
      ]}
      accessibilityLabel={`${count} unread`}
    >
      <AppText
        variant="caption2"
        weight="700"
        maxFontSizeMultiplier={1.2}
        style={{ color: muted ? theme.colors.textSubtle : theme.chat.unreadBadgeText }}
      >
        {count > 99 ? '99+' : String(count)}
      </AppText>
    </View>
  );
});

export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'primary';

/** A small status label on its tinted surface. */
export const StatusBadge = memo(function StatusBadge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: StatusTone;
}) {
  const { colors: c } = useAppearance().theme;
  const palette = {
    neutral: { bg: c.cardMuted, fg: c.textMuted },
    success: { bg: c.successSurface, fg: c.success },
    warning: { bg: c.warningSurface, fg: c.warning },
    danger: { bg: c.dangerSurface, fg: c.danger },
    info: { bg: c.infoSurface, fg: c.info },
    primary: { bg: c.selected, fg: c.primary },
  }[tone];
  return (
    <View style={[styles.status, { backgroundColor: palette.bg }]}>
      <AppText variant="caption1" weight="600" style={{ color: palette.fg }}>
        {label}
      </AppText>
    </View>
  );
});

const styles = StyleSheet.create({
  count: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: mobileRadius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  status: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: mobileRadius.pill,
    alignSelf: 'flex-start',
  },
});

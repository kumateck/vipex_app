import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing } from '@mobile/theme/layout';
import { AppText } from './app-text';
import { Button } from './button';

type NoticeTone = 'info' | 'success' | 'warning' | 'danger';

const ICON = {
  info: 'information-circle',
  success: 'checkmark-circle',
  warning: 'warning',
  danger: 'alert-circle',
} as const;

/** An inline message on a tinted surface (errors, results, warnings), with an optional action. */
export const Notice = memo(function Notice({
  tone = 'info',
  title,
  message,
  actionLabel,
  onAction,
}: {
  tone?: NoticeTone;
  title?: string | null;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors: c } = useAppearance().theme;
  const palette = {
    info: { bg: c.infoSurface, fg: c.info },
    success: { bg: c.successSurface, fg: c.success },
    warning: { bg: c.warningSurface, fg: c.warning },
    danger: { bg: c.dangerSurface, fg: c.danger },
  }[tone];
  return (
    <View
      style={[styles.root, { backgroundColor: palette.bg }]}
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
    >
      <Ionicons name={ICON[tone]} size={20} color={palette.fg} />
      <View style={styles.body}>
        {title ? (
          <AppText variant="subhead" weight="700" style={{ color: palette.fg }}>
            {title}
          </AppText>
        ) : null}
        <AppText variant="subhead" style={{ color: palette.fg }}>
          {message}
        </AppText>
        {actionLabel && onAction ? (
          <View style={styles.action}>
            <Button title={actionLabel} onPress={onAction} variant="secondary" size="sm" />
          </View>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    gap: mobileSpacing.sm,
    padding: mobileSpacing.md,
    borderRadius: mobileRadius.md,
  },
  body: { flex: 1, gap: 2 },
  action: { marginTop: mobileSpacing.sm, alignSelf: 'flex-start' },
});

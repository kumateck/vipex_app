import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { AppText } from './app-text';
import { Button, type IconName } from './button';

type EmptyStateProps = {
  icon: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export const EmptyState = memo(function EmptyState({
  icon,
  title,
  message,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const { theme } = useAppearance();
  return (
    <View style={styles.root}>
      <View style={[styles.icon, { backgroundColor: theme.colors.cardMuted }]}>
        <Ionicons name={icon} size={28} color={theme.colors.textSubtle} />
      </View>
      <AppText variant="headline" style={styles.center}>
        {title}
      </AppText>
      {message ? (
        <AppText variant="subhead" tone="subtle" style={styles.center}>
          {message}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} variant="secondary" size="sm" />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', gap: 8, padding: 32 },
  icon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  center: { textAlign: 'center' },
});

import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import { getMobileScale } from '@mobile/features/communication/utils';

export { hubStyles } from './hub-styles';

export function SectionTitle({ title }: { title: string }) {
  const { theme } = useAppearance();
  const { width } = useWindowDimensions();
  const scale = getMobileScale(width);
  return (
    <Text
      style={[
        styles.sectionTitle,
        {
          color: theme.colors.textMuted,
          fontSize: mobileTextStyles.eyebrow.fontSize * scale,
        },
      ]}
    >
      {title}
    </Text>
  );
}

export function EmptyText({ value }: { value: string }) {
  const { theme } = useAppearance();
  return <Text style={[mobileTextStyles.body, { color: theme.colors.textSubtle }]}>{value}</Text>;
}

export function BadgeText({ value, tone }: { value: string; tone: 'primary' | 'danger' }) {
  const { theme } = useAppearance();
  const isDanger = tone === 'danger';
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: isDanger ? theme.colors.danger : theme.colors.primary,
        },
      ]}
    >
      <Text style={[styles.badgeText, { color: theme.colors.primaryText }]}>{value}</Text>
    </View>
  );
}

export function formatTime(value?: string | null) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  const now = new Date();
  const sameDay =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();
  return sameDay
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString();
}

export function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  const first = parts[0] ?? '';
  const second = parts[1] ?? '';
  if (!second) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
}

const styles = StyleSheet.create({
  sectionTitle: {
    ...mobileTextStyles.eyebrow,
    marginTop: mobileSpacing.sm,
    textTransform: 'uppercase',
  },
  badge: {
    borderRadius: mobileRadius.pill,
    paddingVertical: 2,
    paddingHorizontal: mobileSpacing.sm,
    minWidth: 22,
    alignItems: 'center',
  },
  badgeText: { ...mobileTextStyles.caption2, fontWeight: '700' },
});

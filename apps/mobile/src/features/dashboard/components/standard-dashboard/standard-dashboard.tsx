import { StyleSheet, Text, View } from 'react-native';
import { AppText, Card, Screen, ScreenHeader } from '@mobile/components/ui/v2';
import { useAuth } from '@mobile/providers/auth-provider';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import { DashboardHeaderActions } from '../dashboard-screen';

export function StandardDashboard() {
  const { theme } = useAppearance();
  const { session } = useAuth();
  const user = session.user;

  return (
    <Screen
      header={
        <ScreenHeader
          large
          title="Dashboard"
          subtitle={`Welcome back, ${user?.fullname ?? user?.email ?? 'User'}`}
          actions={<DashboardHeaderActions />}
        />
      }
    >
      <Card>
        <AppText variant="headline" style={styles.cardTitle}>
          Account
        </AppText>
        {[
          ['Role', user?.role?.name ?? '—'],
          ['Branch', user?.branch?.name ?? '—'],
          ['Email', user?.email ?? '—'],
        ].map(([label, value]) => (
          <View key={label} style={[styles.metaRow, { borderTopColor: theme.colors.separator }]}>
            <AppText variant="subhead" tone="subtle" style={styles.cardBody}>
              {label}
            </AppText>
            <Text numberOfLines={1} style={[styles.metaValue, { color: theme.colors.text }]}>
              {value}
            </Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardTitle: { ...mobileTextStyles.headline },
  cardBody: { ...mobileTextStyles.subhead },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: mobileSpacing.md,
    paddingVertical: mobileSpacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metaValue: { ...mobileTextStyles.subhead, flex: 1, textAlign: 'right', fontWeight: '600' },
});

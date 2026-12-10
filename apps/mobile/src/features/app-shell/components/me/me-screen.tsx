import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  AppText,
  Avatar,
  ListRow,
  ScreenHeader,
  SegmentedControl,
  Surface,
} from '@mobile/components/ui/v2';
import { BranchSwitchCard } from '@mobile/features/auth/branch-switch';
import { canChangeOwnPassword } from '@mobile/lib/permissions';
import type { AppearanceMode } from '@mobile/lib/storage';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { useAuth } from '@mobile/providers/auth-provider';
import { accountRows } from '../../utils/account-summary';
import { MeDiagnostics } from './me-diagnostics';

const MODES: { value: AppearanceMode; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

/** Me: who you are, branch, appearance, password, network check and sign out. */
export function MeScreen() {
  const { theme, mode, setMode } = useAppearance();
  const { session, logout } = useAuth();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const user = session.user;
  const name = user?.fullname || user?.email || 'VIPEX user';
  const signOut = () =>
    Alert.alert('Sign out?', 'You will need your password to sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void logout() },
    ]);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.bg }]}>
      <ScreenHeader title="Me" large />
      <ScrollView contentContainerStyle={styles.body}>
        <Surface style={styles.profile}>
          <Avatar name={name} size={56} />
          <View style={styles.flex}>
            <AppText variant="title3" numberOfLines={2}>
              {name}
            </AppText>
            <AppText variant="subhead" tone="subtle" numberOfLines={1}>
              {[user?.role?.name, user?.branch?.name].filter(Boolean).join(' · ') || '-'}
            </AppText>
          </View>
        </Surface>

        <Surface padded={false} style={styles.clip}>
          {accountRows(user).map(([label, value]) => (
            <View key={label} style={[styles.row, { borderBottomColor: theme.colors.border }]}>
              <AppText variant="subhead" tone="subtle">
                {label}
              </AppText>
              <AppText variant="subhead" weight="600" numberOfLines={1} style={styles.value}>
                {value}
              </AppText>
            </View>
          ))}
        </Surface>

        <BranchSwitchCard />

        <View style={styles.section}>
          <AppText variant="eyebrow" tone="subtle" accessibilityRole="header">
            APPEARANCE
          </AppText>
          <SegmentedControl
            segments={MODES}
            value={mode}
            onChange={(value) => void setMode(value)}
            label="Appearance"
          />
        </View>

        <Surface padded={false} style={styles.clip}>
          {canChangeOwnPassword(user?.permissions ?? []) ? (
            <ListRow
              title="Change password"
              chevron
              leading={<Ionicons name="key-outline" size={22} color={theme.colors.text} />}
              onPress={() => navigation.navigate('ChangePassword')}
            />
          ) : null}
          <ListRow
            title="Sign out"
            leading={<Ionicons name="log-out-outline" size={22} color={theme.colors.danger} />}
            onPress={signOut}
            accessibilityLabel="Sign out"
          />
        </Surface>

        <MeDiagnostics />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: 16, gap: 16, paddingBottom: 32 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  flex: { flex: 1, gap: 2 },
  clip: { overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  value: { flexShrink: 1, textAlign: 'right' },
  section: { gap: 8, paddingHorizontal: 4 },
});

import { useState } from 'react';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Screen,
  TextField,
} from '@mobile/components/ui/v2';
import { Alert } from 'react-native';
import { changePassword } from '@mobile/features/auth/services/password-api';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { useAuth } from '@mobile/providers/auth-provider';
import { canChangeOwnPassword } from '@mobile/lib/permissions';

export function ChangePasswordScreen() {
  const { session, withAuth } = useAuth();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const canChange = canChangeOwnPassword(session.user?.permissions);

  if (!canChange) {
    return (
      <Screen scrollable={false}>
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="You do not have permission to change your password."
        />
      </Screen>
    );
  }

  async function handleChange() {
    setLoading(true);
    try {
      await withAuth((token) => changePassword(token, oldPassword, newPassword));
      Alert.alert('Success', 'Password changed successfully.');
      setOldPassword('');
      setNewPassword('');
    } catch (err) {
      Alert.alert('Failed', getMobileErrorMessage(err, 'Unable to change password'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <PageHeader title="Change Password" subtitle={session.user?.email ?? undefined} />
      <Card>
        <AppText variant="footnote" weight="600" tone="muted">
          Current password
        </AppText>
        <TextField
          secureToggle
          value={oldPassword}
          onChangeText={setOldPassword}
          placeholder="Current password"
        />
        <AppText variant="footnote" weight="600" tone="muted">
          New password
        </AppText>
        <TextField
          secureToggle
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="New password"
        />
        <Button title="Update Password" onPress={() => void handleChange()} loading={loading} />
      </Card>
    </Screen>
  );
}

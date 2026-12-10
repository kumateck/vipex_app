import { useState } from 'react';
import { AppText, Button, Card, PageHeader, Screen, TextField } from '@mobile/components/ui/v2';
import { StyleSheet, View } from 'react-native';
import { setPassword as setPasswordApi } from '@mobile/features/auth/services/password-api';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

export function SetPasswordScreen() {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSetPassword() {
    setStatus(null);
    setError(null);
    try {
      if (otp.trim().length !== 6) throw new Error('OTP must be 6 digits.');
      if (password !== confirm) throw new Error('Passwords do not match.');
      await setPasswordApi(email.trim(), otp.trim(), password);
      setStatus('Password set successfully. You can login now.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Set password failed');
    }
  }

  return (
    <Screen>
      <PageHeader title="Set Password" />
      <Card>
        <View style={styles.formGroup}>
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="you@example.com"
          />
        </View>
        <View style={styles.formGroup}>
          <TextField
            label="Invitation OTP (6 digits)"
            value={otp}
            onChangeText={(v: string) => setOtp(v.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            placeholder="123456"
            maxLength={6}
          />
        </View>
        <TextField
          secureToggle
          value={password}
          onChangeText={setPassword}
          placeholder="New password"
        />
        <TextField
          secureToggle
          value={confirm}
          onChangeText={setConfirm}
          placeholder="Confirm new password"
        />
        {status ? (
          <AppText variant="footnote" tone="success" style={styles.success}>
            {status}
          </AppText>
        ) : null}
        {error ? (
          <AppText variant="footnote" tone="danger" style={styles.error}>
            {error}
          </AppText>
        ) : null}
        <Button title="Set Password" onPress={() => void handleSetPassword()} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  formGroup: { gap: mobileSpacing.sm - 2 },
  success: { ...mobileTextStyles.footnote, fontWeight: '600' },
  error: { ...mobileTextStyles.footnote, fontWeight: '600' },
});

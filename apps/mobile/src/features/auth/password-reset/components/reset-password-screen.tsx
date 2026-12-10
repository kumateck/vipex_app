import { useMemo, useState } from 'react';
import { AppText, Button, Card, PageHeader, Screen, TextField } from '@mobile/components/ui/v2';
import { StyleSheet, View } from 'react-native';
import { Link, useLocalSearchParams } from '@mobile/navigation/router-compat';
import { resetPassword } from '@mobile/features/auth/services/password-api';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

export function ResetPasswordScreen() {
  const { theme } = useAppearance();
  const params = useLocalSearchParams<{ email?: string }>();
  const initialEmail = useMemo(
    () => (typeof params.email === 'string' ? params.email : ''),
    [params.email],
  );
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleReset() {
    setStatus(null);
    setError(null);
    try {
      if (otp.trim().length !== 6) throw new Error('OTP must be 6 digits.');
      if (password !== confirm) throw new Error('Passwords do not match.');
      await resetPassword(email.trim(), otp.trim(), password);
      setStatus('Password reset successful. You can login now.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed');
    }
  }

  return (
    <Screen>
      <PageHeader title="Reset Password" />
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
            label="OTP (6 digits)"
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
        <Button title="Reset Password" onPress={() => void handleReset()} />
        {status ? (
          <Link href="/(auth)/login" style={[styles.link, { color: theme.colors.secondary }]}>
            Back to login
          </Link>
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  formGroup: { gap: mobileSpacing.sm - 2 },
  success: { ...mobileTextStyles.footnote, fontWeight: '600' },
  error: { ...mobileTextStyles.footnote, fontWeight: '600' },
  link: { ...mobileTextStyles.footnote, fontWeight: '700' },
});

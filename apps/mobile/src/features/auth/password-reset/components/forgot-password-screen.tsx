import { useState } from 'react';
import { AppText, Button, Card, PageHeader, Screen, TextField } from '@mobile/components/ui/v2';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, router } from '@mobile/navigation/router-compat';
import { forgotPassword } from '@mobile/features/auth/services/password-api';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

export function ForgotPasswordScreen() {
  const { theme } = useAppearance();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setLoading(true);
    setError(null);
    setStatus(null);
    try {
      const normalizedEmail = email.trim();
      await forgotPassword(normalizedEmail);
      setStatus('If the account exists, a 6-digit OTP has been sent.');
      router.push({
        pathname: '/(auth)/reset-password',
        params: { email: normalizedEmail },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit request');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <PageHeader
        title="Forgot Password"
        subtitle="Enter your email and we will send a 6-digit OTP."
      />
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
        <Button title="Send OTP" onPress={() => void handleSubmit()} loading={loading} />
      </Card>
      <Link href="/(auth)/login" asChild>
        <Pressable style={{ marginTop: 4 }} hitSlop={8}>
          <Text style={[styles.back, { color: theme.colors.secondary }]}>Back to login</Text>
        </Pressable>
      </Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  formGroup: { gap: mobileSpacing.sm - 2 },
  success: { ...mobileTextStyles.footnote, fontWeight: '600' },
  error: { ...mobileTextStyles.footnote, fontWeight: '600' },
  back: { ...mobileTextStyles.footnote, fontWeight: '700' },
});

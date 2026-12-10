import { StyleSheet, View } from 'react-native';
import { AppText, TextField } from '@mobile/components/ui/v2';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type { SelfServiceContactForm } from '../../utils';

type Props = {
  title: string;
  contact: SelfServiceContactForm;
  error: string | null;
  onChange: (field: keyof SelfServiceContactForm, value: string) => void;
};

export function SelfServiceContactFields({ title, contact, error, onChange }: Props) {
  return (
    <View style={styles.section}>
      <AppText variant="headline" style={styles.title}>
        {title}
      </AppText>
      <TextField
        label="Full name"
        value={contact.fullname}
        onChangeText={(value) => onChange('fullname', value)}
        maxLength={255}
        autoCapitalize="words"
      />
      <TextField
        label="Phone"
        value={contact.phone}
        onChangeText={(value) => onChange('phone', value)}
        keyboardType="phone-pad"
        placeholder="0241234567"
      />
      <TextField
        label="Backup phone (optional)"
        value={contact.phone2}
        onChangeText={(value) => onChange('phone2', value)}
        keyboardType="phone-pad"
        placeholder="0241234567"
      />
      {error ? (
        <AppText variant="footnote" tone="danger" style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: mobileSpacing.xs },
  title: { ...mobileTextStyles.headline },
  error: { ...mobileTextStyles.footnote },
});

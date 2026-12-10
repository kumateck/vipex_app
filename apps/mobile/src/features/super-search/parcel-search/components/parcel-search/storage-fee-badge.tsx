import { StyleSheet } from 'react-native';
import { AppText } from '@mobile/components/ui/v2';
import { mobileTextStyles } from '@mobile/theme/layout';

export function StorageFeeBadge({ storageChargePsw }: { storageChargePsw?: number | null }) {
  const amountPsw = Number(storageChargePsw ?? 0);
  if (amountPsw <= 0) return null;

  return (
    <AppText variant="caption1" tone="warning" style={styles.badge}>
      Storage fee · GHS {(amountPsw / 100).toFixed(2)}
    </AppText>
  );
}

const styles = StyleSheet.create({
  badge: {
    ...mobileTextStyles.caption1,
    fontWeight: '700',
  },
});

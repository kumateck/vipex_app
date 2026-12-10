import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card } from '@mobile/components/ui/v2';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

export function CashierReportLinkCard({ onPress }: { onPress: () => void }) {
  const { theme } = useAppearance();
  return (
    <Card>
      <View style={styles.heading}>
        <View style={[styles.icon, { backgroundColor: `${theme.colors.secondary}18` }]}>
          <Ionicons name="document-text-outline" size={23} color={theme.colors.secondary} />
        </View>
        <View style={styles.copy}>
          <AppText variant="headline" style={styles.title}>
            Detailed cashier report
          </AppText>
          <AppText variant="caption1" tone="muted" style={styles.subtitle}>
            Review sender and receiver payments, payment methods, and To Be Paid parcels.
          </AppText>
        </View>
      </View>
      <Button title="View Detailed Report" variant="secondary" onPress={onPress} />
    </Card>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: mobileSpacing.md },
  icon: {
    width: 46,
    height: 46,
    borderRadius: mobileRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  title: { ...mobileTextStyles.headline },
  subtitle: { ...mobileTextStyles.caption1 },
});

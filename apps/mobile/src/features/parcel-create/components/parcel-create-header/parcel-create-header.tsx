import { useNavigation } from '@react-navigation/native';
import { AppText } from '@mobile/components/ui/v2';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { PaymentResponsibility } from '@mobile/constants/payment';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type { MobilePaymentResponsibility } from '../../mobile-parcel-payment-plan';

export function ParcelCreateHeader({
  paymentResponsibility,
  nonIndividualSender,
}: {
  paymentResponsibility: MobilePaymentResponsibility;
  nonIndividualSender?: boolean;
}) {
  const { theme } = useAppearance();
  const navigation = useNavigation();
  const title = nonIndividualSender
    ? 'Other Customer Booking'
    : paymentResponsibility === PaymentResponsibility.SENDER
      ? 'Create Paid Parcel'
      : 'Create TobePaid Parcel';

  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={8}
        onPress={() => navigation.goBack()}
        style={({ pressed }) => [styles.menuButton, { opacity: pressed ? 0.6 : 1 }]}
      >
        <Ionicons name="chevron-back" size={26} color={theme.colors.text} />
      </Pressable>
      <View style={styles.titleGroup}>
        <AppText variant="largeTitle" style={styles.title}>
          {title}
        </AppText>
        <AppText variant="subhead" tone="subtle" style={styles.subtitle}>
          {nonIndividualSender
            ? 'Book parcels for Business, Family, Friends, Director, or Staff senders.'
            : paymentResponsibility === PaymentResponsibility.RECIPIENT
              ? 'Choose whether to queue the parcel or complete it and print a sticker here.'
              : 'Create the booking here, then complete sender payment at the cashier.'}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: mobileSpacing.sm,
  },
  menuButton: { paddingVertical: 3, paddingRight: mobileSpacing.xs },
  titleGroup: { flex: 1, gap: 4 },
  title: { ...mobileTextStyles.largeTitle },
  subtitle: { ...mobileTextStyles.subhead },
});

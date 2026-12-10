import type { ComponentProps } from 'react';
import { AppText, Card } from '@mobile/components/ui/v2';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import { formatMoneyPsw } from '../../utils';

function PaymentRow(props: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  detail: string;
  amountPsw: number;
  color: string;
}) {
  const { theme } = useAppearance();
  return (
    <View style={styles.row}>
      <View style={[styles.icon, { backgroundColor: `${props.color}16` }]}>
        <Ionicons name={props.icon} size={19} color={props.color} />
      </View>
      <View style={styles.copy}>
        <AppText variant="subhead" style={styles.label}>
          {props.label}
        </AppText>
        <AppText variant="caption2" tone="subtle" style={styles.detail}>
          {props.detail}
        </AppText>
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.amount, { color: theme.colors.text }]}
      >
        {formatMoneyPsw(props.amountPsw)}
      </Text>
    </View>
  );
}

export function RiderPaymentBreakdown(props: {
  toBePaidReceivedPsw: number;
  deliveryFeeReceivedPsw: number;
}) {
  const { theme } = useAppearance();
  return (
    <Card>
      <View style={styles.header}>
        <View>
          <AppText variant="headline" style={styles.title}>
            Collection breakdown
          </AppText>
          <AppText variant="caption1" tone="subtle" style={styles.subtitle}>
            Cash held by rider today
          </AppText>
        </View>
        <View style={[styles.receiptIcon, { backgroundColor: theme.colors.cardMuted }]}>
          <Ionicons name="receipt-outline" size={20} color={theme.colors.primary} />
        </View>
      </View>
      <View style={[styles.divider, { backgroundColor: theme.colors.separator }]} />
      <PaymentRow
        icon="swap-horizontal-outline"
        label="To-be-paid collected"
        detail="In-transit parcel amount"
        amountPsw={props.toBePaidReceivedPsw}
        color={theme.colors.secondary}
      />
      <PaymentRow
        icon="bicycle-outline"
        label="Delivery fee"
        detail="Doorstep delivery charge"
        amountPsw={props.deliveryFeeReceivedPsw}
        color={theme.colors.success}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...mobileTextStyles.headline },
  subtitle: { ...mobileTextStyles.caption1, marginTop: 2 },
  receiptIcon: {
    width: 38,
    height: 38,
    borderRadius: mobileRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: { height: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: mobileSpacing.sm },
  icon: {
    width: 40,
    height: 40,
    borderRadius: mobileRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, minWidth: 0 },
  label: { ...mobileTextStyles.subhead, fontWeight: '700' },
  detail: { ...mobileTextStyles.caption2, marginTop: 1 },
  amount: { ...mobileTextStyles.subhead, maxWidth: '34%', fontWeight: '800', textAlign: 'right' },
});

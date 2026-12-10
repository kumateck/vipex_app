import { StyleSheet, View } from 'react-native';
import { AppText, Card } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing } from '@mobile/theme/layout';

type PaymentBreakdownCardProps = {
  deliveryFeePsw: number;
  transitFeePsw: number;
  senderPaidTransit: boolean;
};

function formatPsw(amountPsw: number) {
  return `GH₵ ${(amountPsw / 100).toFixed(2)}`;
}

function Row({ label, value, border }: { label: string; value: string; border: string }) {
  return (
    <View style={[styles.row, { borderBottomColor: border }]}>
      <AppText variant="subhead" weight="600" tone="muted">
        {label}
      </AppText>
      <AppText variant="subhead" weight="700">
        {value}
      </AppText>
    </View>
  );
}

export function PaymentBreakdownCard({
  deliveryFeePsw,
  transitFeePsw,
  senderPaidTransit,
}: PaymentBreakdownCardProps) {
  const { theme } = useAppearance();
  const collectTransit = senderPaidTransit ? 0 : transitFeePsw;
  const total = deliveryFeePsw + collectTransit;

  return (
    <Card>
      <AppText variant="headline">Payment Breakdown</AppText>
      <Row label="Delivery Fee" value={formatPsw(deliveryFeePsw)} border={theme.colors.separator} />
      <Row label="Transit Fee" value={formatPsw(collectTransit)} border={theme.colors.separator} />
      <View style={[styles.row, styles.total]}>
        <AppText variant="subhead" weight="700">
          Total To Collect
        </AppText>
        <AppText variant="title3" weight="700" tone="primary">
          {formatPsw(total)}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: mobileSpacing.sm,
  },
  total: { paddingTop: 4, borderBottomWidth: 0 },
});

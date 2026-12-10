import { memo } from 'react';
import { AppText, TextField } from '@mobile/components/ui/v2';
import { StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

type Props = {
  principal: string;
  deliveryFee: string;
  disabled?: boolean;
  onPrincipalChange: (value: string) => void;
  onDeliveryFeeChange: (value: string) => void;
};

export const RiderCollectionFields = memo(function RiderCollectionFields(props: Props) {
  const { theme } = useAppearance();
  return (
    <View style={styles.wrap}>
      <View>
        <AppText variant="subhead" style={styles.title}>
          Amount collected
        </AppText>
        <AppText variant="caption1" tone="subtle" style={styles.subtitle}>
          Cash currently held by the rider.
        </AppText>
      </View>
      <View style={[styles.note, { backgroundColor: `${theme.colors.primary}12` }]}>
        <Ionicons name="information-circle-outline" size={18} color={theme.colors.primary} />
        <AppText variant="caption1" tone="muted" style={styles.noteText}>
          The delivery cashier will create the official payment when you return to the office.
        </AppText>
      </View>
      <View style={styles.amounts}>
        <View style={styles.field}>
          <TextField
            label="To-be-paid collected (GHS)"
            value={props.principal}
            onChangeText={props.onPrincipalChange}
            inputMode="decimal"
            keyboardType="decimal-pad"
            editable={!props.disabled}
          />
        </View>
        <View style={styles.field}>
          <TextField
            label="Delivery fee collected (GHS)"
            value={props.deliveryFee}
            onChangeText={props.onDeliveryFeeChange}
            inputMode="decimal"
            keyboardType="decimal-pad"
            editable={!props.disabled}
          />
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: mobileSpacing.sm },
  title: { ...mobileTextStyles.subhead, fontWeight: '700' },
  subtitle: { ...mobileTextStyles.caption1, marginTop: 2 },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: mobileSpacing.xs,
    borderRadius: mobileRadius.md,
    padding: mobileSpacing.sm,
  },
  noteText: { ...mobileTextStyles.caption1, flex: 1 },
  amounts: { flexDirection: 'row', gap: mobileSpacing.sm },
  field: { flex: 1, minWidth: 0, gap: 5 },
});

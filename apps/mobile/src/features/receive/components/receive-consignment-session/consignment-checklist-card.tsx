import { ParcelInstructions } from '@mobile/components/courier';
import { AppText, Card } from '@mobile/components/ui/v2';
import { pickupOfficeLabel } from '@/shared/shipments/receiving-office';
import type { ParcelHandoverNoteIndicator } from '@/shared/shipments/parcel-handover-note';
import { ParcelHandoverNoteAction } from '@mobile/features/operations/parcel-handover-note';
import { StyleSheet, Text, View } from 'react-native';
import type { ReceivingConsignmentItem } from '../../services';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

type ConsignmentChecklistCardProps = {
  items: (ReceivingConsignmentItem & ParcelHandoverNoteIndicator)[];
  loading: boolean;
};

export function ConsignmentChecklistCard({ items, loading }: ConsignmentChecklistCardProps) {
  const { theme } = useAppearance();
  return (
    <Card>
      <AppText variant="headline" style={styles.title}>
        Checklist
      </AppText>
      {loading ? (
        <AppText variant="subhead" tone="subtle" style={styles.helper}>
          Loading...
        </AppText>
      ) : null}
      {!loading && items.length === 0 ? (
        <AppText variant="subhead" tone="subtle" style={styles.helper}>
          No parcels in this consignment.
        </AppText>
      ) : null}
      {!loading && items.length > 0 ? (
        <View style={styles.list}>
          {items.map((item) => (
            <View
              key={item.parcelId}
              style={[styles.row, { borderTopColor: theme.colors.separator }]}
            >
              <View style={styles.itemText}>
                <AppText variant="subhead" style={styles.code}>
                  {item.bookingCode}
                </AppText>
                <ParcelInstructions callSender={item.callSender} />
                <ParcelHandoverNoteAction
                  parcelId={item.parcelId}
                  hasHandoverNote={item.hasHandoverNote}
                  handoverNoteCritical={item.handoverNoteCritical}
                />
                <AppText variant="caption1" tone="subtle" style={styles.meta}>
                  {item.receiverName}
                </AppText>
                {item.receivingOfficeName ? (
                  <AppText variant="caption1" style={styles.meta}>
                    {pickupOfficeLabel(item.pickupLocationName, item.receivingOfficeName)}
                  </AppText>
                ) : null}
              </View>
              <Text
                style={[
                  styles.status,
                  { color: item.arrivedAt ? theme.colors.success : theme.colors.textMuted },
                ]}
              >
                {item.arrivedAt ? 'Arrived' : 'Pending'}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { ...mobileTextStyles.headline },
  helper: { ...mobileTextStyles.subhead },
  list: { marginTop: -mobileSpacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: mobileSpacing.sm,
    paddingVertical: mobileSpacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  itemText: { flex: 1 },
  code: { ...mobileTextStyles.subhead, fontWeight: '700' },
  meta: { ...mobileTextStyles.caption1 },
  status: { ...mobileTextStyles.caption1, fontWeight: '700' },
});

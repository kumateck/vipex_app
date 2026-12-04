import { ParcelInstructions } from '@mobile/components/courier';
import { pickupOfficeLabel } from '@/shared/shipments/receiving-office';
import type { ParcelHandoverNoteIndicator } from '@/shared/shipments/parcel-handover-note';
import { ParcelHandoverNoteAction } from '@mobile/features/operations/parcel-handover-note';
import { StyleSheet, Text, View } from 'react-native';
import type { ReceivingConsignmentItem } from '../../services';
import { AppCard } from '@/components/ui/mobile';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

type ConsignmentChecklistCardProps = {
  items: (ReceivingConsignmentItem & ParcelHandoverNoteIndicator)[];
  loading: boolean;
};

export function ConsignmentChecklistCard({ items, loading }: ConsignmentChecklistCardProps) {
  const { theme } = useAppearance();
  return (
    <AppCard>
      <Text style={[styles.title, { color: theme.colors.text }]}>Checklist</Text>
      {loading ? (
        <Text style={[styles.helper, { color: theme.colors.textSubtle }]}>Loading...</Text>
      ) : null}
      {!loading && items.length === 0 ? (
        <Text style={[styles.helper, { color: theme.colors.textSubtle }]}>
          No parcels in this consignment.
        </Text>
      ) : null}
      {!loading && items.length > 0 ? (
        <View style={styles.list}>
          {items.map((item) => (
            <View
              key={item.parcelId}
              style={[styles.row, { borderTopColor: theme.colors.separator }]}
            >
              <View style={styles.itemText}>
                <Text style={[styles.code, { color: theme.colors.text }]}>{item.bookingCode}</Text>
                <ParcelInstructions callSender={item.callSender} />
                <ParcelHandoverNoteAction
                  parcelId={item.parcelId}
                  hasHandoverNote={item.hasHandoverNote}
                  handoverNoteCritical={item.handoverNoteCritical}
                />
                <Text style={[styles.meta, { color: theme.colors.textSubtle }]}>
                  {item.receiverName}
                </Text>
                {item.receivingOfficeName ? (
                  <Text style={[styles.meta, { color: theme.colors.text }]}>
                    {pickupOfficeLabel(item.pickupLocationName, item.receivingOfficeName)}
                  </Text>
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
    </AppCard>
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

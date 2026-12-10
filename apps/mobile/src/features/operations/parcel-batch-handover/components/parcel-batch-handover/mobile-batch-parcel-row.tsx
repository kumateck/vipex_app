import { ParcelInstructions } from '@mobile/components/courier';
import { AppText, Card } from '@mobile/components/ui/v2';
import { memo } from 'react';
import { Pressable, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ParcelHandoverNoteAction } from '@mobile/features/operations/parcel-handover-note';
import { PickupOfficeText } from '@mobile/features/operations/parcel-receiving-office';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { BatchPickupParcel } from '@/shared/shipments/parcel-batch-handover';
import { formatBatchAmount } from '@/features/operations/parcel-batch-handover/utils';

export const MobileBatchParcelRow = memo(function MobileBatchParcelRow({
  row,
  checked,
  disabled,
  toggle,
}: {
  row: BatchPickupParcel;
  checked: boolean;
  disabled: boolean;
  toggle: (parcel: BatchPickupParcel) => void;
}) {
  const { theme } = useAppearance();
  const blocked = disabled || Boolean(row.blockedReason);
  return (
    <Card>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled: blocked }}
        disabled={blocked}
        onPress={() => toggle(row)}
        style={{ flexDirection: 'row', gap: 10 }}
      >
        <Ionicons
          name={checked ? 'checkbox-outline' : 'square-outline'}
          size={23}
          color={checked ? theme.colors.primary : theme.colors.textMuted}
        />
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="subhead" weight="600">
            {row.trackingCode} · {row.receiverName}
          </AppText>
          <AppText variant="subhead" tone="muted">
            {row.bookingCode} · {row.parcelDetails}
          </AppText>
          <ParcelInstructions callSender={row.callSender} />
          <PickupOfficeText
            location={row.pickupLocationName}
            office={row.receivingOfficeName}
            style={{ color: theme.colors.textMuted }}
          />
          {row.queueNumber != null ? (
            <AppText variant="subhead" tone="muted">
              Queue #{row.queueNumber}
            </AppText>
          ) : null}
          {row.principalPsw + row.storagePsw > 0 ? (
            <AppText variant="subhead">
              {formatBatchAmount(row.principalPsw + row.storagePsw)} due
            </AppText>
          ) : null}
          {row.blockedReason ? (
            <AppText variant="subhead" tone="danger">
              {row.blockedReason}
            </AppText>
          ) : null}
        </View>
      </Pressable>
      <ParcelHandoverNoteAction
        parcelId={row.id}
        hasHandoverNote={row.hasHandoverNote}
        handoverNoteCritical={row.handoverNoteCritical}
      />
    </Card>
  );
});

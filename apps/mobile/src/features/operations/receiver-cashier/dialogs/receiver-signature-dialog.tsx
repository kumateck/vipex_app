import { useState } from 'react';
import { FlatList, Modal, StyleSheet, Text, View } from 'react-native';
import type { BatchSignatureParcel } from '@/shared/shipments/batch-signature-request';
import { CustomerSignaturePad, ParcelInstructions } from '@mobile/components/courier';
import { AppButton } from '@mobile/components/ui/mobile';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import { isReceiverCashierSignature } from '@/shared/shipments/receiver-cashier-signature';
import type { ParcelReceivingOffice } from '@/shared/shipments/receiving-office';
import { PickupOfficeText } from '@mobile/features/operations/parcel-receiving-office';

type Props = {
  collector: string;
  trackingCode: string;
  pickup: ParcelReceivingOffice;
  parcels?: BatchSignatureParcel[];
  callSender?: boolean;
  busy: boolean;
  error: string;
  onClose: () => void;
  onSave: (signature: string) => void;
};

export function ReceiverSignatureDialog({
  collector,
  trackingCode,
  pickup,
  parcels,
  callSender,
  busy,
  error,
  onClose,
  onSave,
}: Props) {
  const { theme } = useAppearance();
  const [drawing, setDrawing] = useState('');
  const usable = isReceiverCashierSignature({ source: 'touchscreen', signatureImage: drawing });
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          accessibilityViewIsModal
          style={[styles.card, { backgroundColor: theme.colors.bgElevated }]}
        >
          <Text style={[mobileTextStyles.title3, { color: theme.colors.text }]}>
            Signature for {trackingCode}
          </Text>
          <ParcelInstructions callSender={callSender} />
          <PickupOfficeText
            location={pickup.pickupLocationName}
            office={pickup.receivingOfficeName}
            style={{ color: theme.colors.textMuted }}
          />
          <Text style={{ color: theme.colors.textMuted }}>
            {collector}, sign to acknowledge receipt of{' '}
            {parcels ? `all ${parcels.length} listed parcels` : 'this parcel'}.
          </Text>
          {parcels ? (
            <FlatList
              style={{ maxHeight: 140 }}
              data={parcels}
              keyExtractor={(parcel) => parcel.id}
              renderItem={renderBatchSignatureParcel}
            />
          ) : null}
          <CustomerSignaturePad disabled={busy} onChange={setDrawing} />
          {drawing && !usable ? (
            <Text style={{ color: theme.colors.danger }}>
              Clear the pad and draw your signature again.
            </Text>
          ) : null}
          {error ? (
            <Text accessibilityLiveRegion="polite" style={{ color: theme.colors.danger }}>
              {error}
            </Text>
          ) : null}
          <View style={styles.actions}>
            <AppButton title="Cancel" variant="secondary" disabled={busy} onPress={onClose} />
            <AppButton
              title={busy ? 'Saving…' : 'Save signature'}
              disabled={!usable || busy}
              onPress={() => onSave(drawing)}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function renderBatchSignatureParcel({ item }: { item: BatchSignatureParcel }) {
  return <BatchSignatureParcelRow parcel={item} />;
}

function BatchSignatureParcelRow({ parcel }: { parcel: BatchSignatureParcel }) {
  const { theme } = useAppearance();
  return (
    <View>
      <Text style={{ color: theme.colors.text }}>
        {parcel.bookingCode} · {parcel.trackingCode}
      </Text>
      <ParcelInstructions callSender={parcel.callSender} />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: mobileSpacing.md,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  card: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '95%',
    padding: mobileSpacing.md,
    gap: mobileSpacing.md,
    borderRadius: mobileRadius.lg,
  },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: mobileSpacing.sm },
});

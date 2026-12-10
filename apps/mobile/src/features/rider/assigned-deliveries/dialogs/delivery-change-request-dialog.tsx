import { useState } from 'react';
import { AppText, Button, TextField } from '@mobile/components/ui/v2';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileShadow, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type { RiderDeliveryChangeInput, RiderDeliveryChangeTarget } from '../types';

type Props = {
  target: RiderDeliveryChangeTarget;
  busy: boolean;
  onClose: () => void;
  onSubmit: (input: RiderDeliveryChangeInput) => void;
};

export function DeliveryChangeRequestDialog({ target, busy, onClose, onSubmit }: Props) {
  const { theme } = useAppearance();
  const [address, setAddress] = useState(target.dropoffAddress ?? '');
  const [fee, setFee] = useState('0.00');
  const currentFeePsw = target.deliveryFeePsw ?? 0;
  const [reason, setReason] = useState('');
  const feeNumber = Number(fee);
  const valid =
    address.trim().length >= 3 &&
    reason.trim().length >= 3 &&
    fee.trim().length > 0 &&
    Number.isFinite(feeNumber) &&
    feeNumber >= 0;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[styles.sheet, mobileShadow.modal, { backgroundColor: theme.colors.bgElevated }]}
        >
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <AppText variant="title3" style={styles.title}>
                Request delivery change
              </AppText>
              <AppText variant="caption1" tone="subtle" style={styles.subtitle}>
                {target.bookingCode} · approval required before handover
              </AppText>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.textMuted} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
            <View style={styles.field}>
              <TextField
                label="New delivery address"
                value={address}
                onChangeText={setAddress}
                editable={!busy}
                multiline
              />
            </View>
            <View style={styles.field}>
              <TextField
                label="Additional delivery fee (GHS)"
                value={fee}
                onChangeText={setFee}
                editable={!busy}
                inputMode="decimal"
                keyboardType="decimal-pad"
              />
              {Number.isFinite(feeNumber) && feeNumber >= 0 ? (
                <AppText variant="caption1" tone="muted" style={styles.noteText}>
                  Current fee GHS {(currentFeePsw / 100).toFixed(2)} · New total GHS{' '}
                  {((currentFeePsw + Math.round(feeNumber * 100)) / 100).toFixed(2)}
                </AppText>
              ) : null}
            </View>
            <View style={styles.field}>
              <TextField
                label="Reason for change"
                value={reason}
                onChangeText={setReason}
                editable={!busy}
                multiline
                placeholder="Customer is now at a different location"
              />
            </View>
            <View style={[styles.note, { backgroundColor: `${theme.colors.primary}12` }]}>
              <Ionicons name="information-circle-outline" size={18} color={theme.colors.primary} />
              <AppText variant="caption1" tone="muted" style={styles.noteText}>
                You cannot confirm this delivery while the request is pending.
              </AppText>
            </View>
          </ScrollView>
          <View style={styles.actions}>
            <View style={styles.action}>
              <Button title="Cancel" variant="secondary" onPress={onClose} disabled={busy} />
            </View>
            <View style={styles.action}>
              <Button
                title="Send request"
                loading={busy}
                disabled={!valid || busy}
                onPress={() =>
                  onSubmit({
                    requestedDropoffAddress: address.trim(),
                    additionalDeliveryFeeCedis: fee,
                    reason: reason.trim(),
                  })
                }
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: mobileRadius.xl,
    borderTopRightRadius: mobileRadius.xl,
    padding: mobileSpacing.lg,
    paddingBottom: mobileSpacing.xxl,
    gap: mobileSpacing.lg,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: mobileSpacing.md },
  headerCopy: { flex: 1, minWidth: 0 },
  title: { ...mobileTextStyles.title3 },
  subtitle: { ...mobileTextStyles.caption1, marginTop: 2 },
  form: { gap: mobileSpacing.md },
  field: { gap: 6 },
  note: {
    flexDirection: 'row',
    gap: mobileSpacing.xs,
    borderRadius: mobileRadius.md,
    padding: mobileSpacing.sm,
  },
  noteText: { ...mobileTextStyles.caption1, flex: 1 },
  actions: { flexDirection: 'row', gap: mobileSpacing.sm },
  action: { flex: 1 },
});

import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppButton } from '@mobile/components/ui';
import type { RiderDoorstepRecord } from '@mobile/types/parcels';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileShadow, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import { CustomerSignaturePad, ParcelInstructions } from '@mobile/components/courier';
import { RiderDeliveryOtpFields } from '../components/assigned-deliveries/rider-delivery-otp-fields';
import { RiderCollectionFields } from '../components/rider-collection-fields';
import { RiderThirdPartyFields } from '../components/rider-third-party-fields';
import type { DeliveryHandoverInput } from '../types';
import { useDeliveryHandoverForm } from '../hooks';

type Props = {
  delivery: RiderDoorstepRecord;
  busy: boolean;
  onClose: () => void;
  onConfirm: (input: DeliveryHandoverInput) => void;
};

export function DeliverySignatureDialog(props: Props) {
  const { theme } = useAppearance();
  const form = useDeliveryHandoverForm(props.delivery, props.busy, props.onConfirm);
  const [signing, setSigning] = useState(false);

  return (
    <Modal visible transparent animationType="slide" onRequestClose={props.onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={props.onClose} />
        <View
          style={[styles.sheet, mobileShadow.modal, { backgroundColor: theme.colors.bgElevated }]}
        >
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={[styles.icon, { backgroundColor: `${theme.colors.primary}18` }]}>
              <Ionicons name="create-outline" size={22} color={theme.colors.primary} />
            </View>
            <View style={styles.headerCopy}>
              <Text style={[styles.title, { color: theme.colors.text }]}>
                Confirm customer handover
              </Text>
              <Text style={[styles.subtitle, { color: theme.colors.textSubtle }]} numberOfLines={1}>
                {props.delivery.bookingCode} · {props.delivery.receiverName || 'Receiver'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close signature"
              disabled={props.busy}
              onPress={props.onClose}
              style={styles.close}
            >
              <Ionicons name="close" size={22} color={theme.colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView
            scrollEnabled={!signing}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            <ParcelInstructions callSender={props.delivery.callSender} />
            <RiderThirdPartyFields
              receiver={form.receiver}
              disabled={props.busy || form.otp.busy}
            />
            <RiderCollectionFields
              principal={form.principal}
              deliveryFee={form.deliveryFee}
              disabled={props.busy}
              onPrincipalChange={form.setPrincipal}
              onDeliveryFeeChange={form.setDeliveryFee}
            />
            {form.otpRequired ? (
              <RiderDeliveryOtpFields
                otp={form.otp}
                disabled={props.busy || Boolean(form.receiver.error)}
                telephone={
                  form.receiver.target === 'second'
                    ? form.receiver.secondPhone
                    : form.receiver.mainPhone
                }
              />
            ) : (
              <View style={[styles.notice, { borderColor: theme.colors.warning }]}>
                <Text style={[styles.noticeTitle, { color: theme.colors.text }]}>
                  Receiver OTP is disabled for this branch
                </Text>
                <Text style={[styles.noticeHint, { color: theme.colors.textSubtle }]}>
                  Capture the receiver's signature to confirm handover.
                </Text>
              </View>
            )}
            {form.canSign ? (
              <CustomerSignaturePad
                key={form.signatureKey}
                disabled={props.busy}
                onChange={form.setSignatureImage}
                onSigningChange={setSigning}
              />
            ) : null}
            {!form.amountsValid ? (
              <Text style={[styles.error, { color: theme.colors.danger }]}>
                Enter valid payment amounts.
              </Text>
            ) : null}
          </ScrollView>

          <View style={styles.actions}>
            <View style={styles.actionSecondary}>
              <AppButton
                title="Cancel"
                variant="secondary"
                onPress={props.onClose}
                disabled={props.busy}
              />
            </View>
            <View style={styles.actionPrimary}>
              <AppButton
                title="Confirm handover"
                onPress={form.confirm}
                loading={props.busy}
                disabled={!form.canSubmit}
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    maxHeight: '94%',
    borderTopLeftRadius: mobileRadius.xl,
    borderTopRightRadius: mobileRadius.xl,
    padding: mobileSpacing.lg,
    paddingBottom: mobileSpacing.xxl,
    gap: mobileSpacing.md,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 4,
    backgroundColor: '#64748B',
    alignSelf: 'center',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: mobileSpacing.sm },
  icon: {
    width: 42,
    height: 42,
    borderRadius: mobileRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: { flex: 1, minWidth: 0 },
  title: { ...mobileTextStyles.title3 },
  subtitle: { ...mobileTextStyles.caption1, marginTop: 2 },
  close: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  content: { gap: mobileSpacing.lg, paddingBottom: mobileSpacing.xs },
  error: { ...mobileTextStyles.footnote, fontWeight: '600' },
  notice: { borderWidth: 1, borderRadius: mobileRadius.md, padding: mobileSpacing.md, gap: 2 },
  noticeTitle: { ...mobileTextStyles.subhead, fontWeight: '700' },
  noticeHint: { ...mobileTextStyles.caption1 },
  actions: { flexDirection: 'row', gap: mobileSpacing.sm },
  actionSecondary: { flex: 0.7 },
  actionPrimary: { flex: 1.3 },
});

import { PickupOfficeText } from '@mobile/features/operations/parcel-receiving-office';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppButton } from '@mobile/components/ui';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileShadow, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type { ParcelSearchRow } from '@mobile/types/parcels';
import { CallOutcomeFields, type CallOutcomeFieldsProps } from './call-outcome-fields';

type Props = CallOutcomeFieldsProps & {
  parcel: ParcelSearchRow | null;
  bulkRows: ParcelSearchRow[];
  confirmedSimilar: boolean;
  mixedRouting: boolean;
  onConfirmSimilar: (value: boolean) => void;
  canSave: boolean;
  onCall: () => void;
  onClose: () => void;
  onSave: () => void;
};

export function CallOutcomeDialog(props: Props) {
  const { theme } = useAppearance();
  const bulk = props.bulkRows.length > 0;
  return (
    <Modal
      visible={Boolean(props.parcel)}
      transparent
      animationType="slide"
      onRequestClose={props.onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={props.onClose} />
        <View
          style={[styles.sheet, mobileShadow.modal, { backgroundColor: theme.colors.bgElevated }]}
        >
          <View style={styles.header}>
            <View style={styles.heading}>
              <Text style={[styles.title, { color: theme.colors.text }]}>
                {bulk ? 'Record bulk call outcome' : 'Record call'}
              </Text>
              {!bulk ? (
                <>
                  <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
                    Booking: {props.parcel?.bookingCode ?? ''}
                  </Text>
                  <PickupOfficeText
                    location={props.parcel?.pickupLocationName}
                    office={props.parcel?.receivingOfficeName}
                    style={[styles.subtitle, { color: theme.colors.textMuted }]}
                  />
                </>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close call outcome"
              hitSlop={10}
              disabled={props.saving}
              onPress={props.onClose}
            >
              <Ionicons name="close" size={26} color={theme.colors.textSubtle} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {bulk ? (
              <BulkCallReview {...props} />
            ) : (
              <AppButton
                title={props.parcel?.receiverPhone ? 'Call receiver' : 'Receiver phone unavailable'}
                variant="secondary"
                disabled={!props.parcel?.receiverPhone || props.saving}
                onPress={props.onCall}
              />
            )}
            <CallOutcomeFields {...props} isBulk={bulk} />
          </ScrollView>

          <View style={styles.actions}>
            <View style={styles.action}>
              <AppButton
                title="Cancel"
                variant="secondary"
                disabled={props.saving}
                onPress={props.onClose}
              />
            </View>
            <View style={styles.action}>
              <AppButton
                title={bulk ? 'Save bulk outcome' : 'Save call'}
                loading={props.saving}
                disabled={!props.canSave}
                onPress={props.onSave}
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function BulkCallReview(props: Props) {
  const { theme } = useAppearance();
  const count = props.bulkRows.length;
  const textStyle = [styles.subtitle, { color: theme.colors.text }];
  const showSmsCount =
    (props.callResult !== 'picked' && props.arrivalAction === 'send_sms') ||
    (props.callResult === 'picked' && props.sendSms);
  return (
    <View style={styles.content}>
      <Text style={textStyle}>
        Apply the same call result, note, and next action to {count} selected parcels.
      </Text>
      <Text style={textStyle}>{props.bulkRows.map((row) => row.bookingCode).join(', ')}</Text>
      {props.mixedRouting ? (
        <Text style={textStyle}>Select parcels at the same stage of pickup or delivery.</Text>
      ) : null}
      <Text style={textStyle}>
        I called each selected customer and confirmed the same result and next action.
      </Text>
      <Switch
        accessibilityLabel="Confirm matching call outcomes"
        value={props.confirmedSimilar}
        onValueChange={props.onConfirmSimilar}
        disabled={props.saving}
      />
      {showSmsCount ? (
        <Text style={textStyle}>
          Saving can send up to {count} SMS messages to the main receivers.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.52)' },
  sheet: {
    maxHeight: '92%',
    borderTopLeftRadius: mobileRadius.xl,
    borderTopRightRadius: mobileRadius.xl,
    padding: mobileSpacing.xl,
    paddingBottom: mobileSpacing.xxl,
    gap: mobileSpacing.md,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: mobileSpacing.md },
  heading: { flex: 1, gap: 3 },
  title: { ...mobileTextStyles.title1 },
  subtitle: { ...mobileTextStyles.body },
  content: { gap: mobileSpacing.lg, paddingBottom: mobileSpacing.sm },
  actions: { flexDirection: 'row', gap: mobileSpacing.sm },
  action: { flex: 1 },
});

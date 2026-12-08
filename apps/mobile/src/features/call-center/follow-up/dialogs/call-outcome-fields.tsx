import {
  ARRIVAL_ACTION_LABELS,
  CALL_RESULT_LABELS,
  IN_PROGRESS_CALL_DISPOSITION_LABELS,
  CALL_DISPOSITION_LABELS,
  CALL_RESPONSE_MAX_LENGTH,
  type ArrivalAction,
  type CallResult,
} from '@/shared/shipments/call-center-attempt';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { AppInput, AppLabel } from '@mobile/components/ui';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type { ContactOutcome } from '../types';
import { PHONE_DIGITS } from '../utils';
import { CallChoices } from './call-outcome-choices';

export type CallOutcomeFieldsProps = {
  outcome: ContactOutcome | null;
  callResult: CallResult | null;
  responseNote: string;
  arrivalAction: ArrivalAction | null;
  onArrivalActionChange: (value: ArrivalAction) => void;
  canSetDisposition: boolean;
  onCallResultChange: (value: CallResult) => void;
  onResponseNoteChange: (value: string) => void;
  useSecondReceiver: boolean;
  secondReceiverName: string;
  secondReceiverPhone: string;
  sendSms: boolean;
  sendEmail: boolean;
  saving: boolean;
  onOutcomeChange: (value: ContactOutcome) => void;
  onUseSecondReceiverChange: (value: boolean) => void;
  onSecondReceiverNameChange: (value: string) => void;
  onSecondReceiverPhoneChange: (value: string) => void;
  onSendSmsChange: (value: boolean) => void;
  onSendEmailChange: (value: boolean) => void;
};

export function CallOutcomeFields(props: CallOutcomeFieldsProps & { isBulk: boolean }) {
  const picked = props.callResult === 'picked';
  const showPreference = picked && props.canSetDisposition;
  return (
    <>
      <CallChoices
        label="Call result"
        choices={CALL_RESULT_LABELS}
        value={props.callResult}
        onChange={props.onCallResultChange}
        disabled={props.saving}
      />
      {picked ? (
        <View style={styles.fields}>
          <AppLabel>What did the customer say?</AppLabel>
          <AppInput
            accessibilityLabel="Customer response"
            value={props.responseNote}
            onChangeText={props.onResponseNoteChange}
            maxLength={CALL_RESPONSE_MAX_LENGTH}
            multiline
            editable={!props.saving}
          />
        </View>
      ) : null}
      {picked ? (
        <CallChoices<ContactOutcome>
          label={showPreference ? 'Customer preference' : 'Next action'}
          choices={showPreference ? CALL_DISPOSITION_LABELS : IN_PROGRESS_CALL_DISPOSITION_LABELS}
          value={props.outcome}
          onChange={props.onOutcomeChange}
          disabled={props.saving}
        />
      ) : null}
      {!props.isBulk && showPreference && props.outcome === 'pickup' ? (
        <SecondReceiverFields {...props} />
      ) : null}
      {props.callResult && !picked ? (
        <CallChoices<ArrivalAction>
          label="Next action"
          value={props.arrivalAction}
          onChange={props.onArrivalActionChange}
          disabled={props.saving}
          choices={
            props.canSetDisposition
              ? ARRIVAL_ACTION_LABELS
              : { follow_up: ARRIVAL_ACTION_LABELS.follow_up }
          }
        />
      ) : null}
      {showPreference && props.outcome ? <NotificationFields {...props} /> : null}
    </>
  );
}

function SecondReceiverFields(props: CallOutcomeFieldsProps) {
  const { theme } = useAppearance();
  return (
    <View style={[styles.panel, { borderColor: theme.colors.border }]}>
      <ToggleRow
        label="Use second receiver"
        value={props.useSecondReceiver}
        disabled={props.saving}
        onChange={props.onUseSecondReceiverChange}
      />
      {props.useSecondReceiver ? (
        <View style={styles.fields}>
          <AppLabel>Second receiver name</AppLabel>
          <AppInput
            accessibilityLabel="Second receiver name"
            value={props.secondReceiverName}
            onChangeText={props.onSecondReceiverNameChange}
            placeholder="Full name"
            editable={!props.saving}
          />
          <AppLabel>Second receiver telephone</AppLabel>
          <AppInput
            accessibilityLabel="Second receiver telephone"
            value={props.secondReceiverPhone}
            onChangeText={props.onSecondReceiverPhoneChange}
            placeholder="10-digit telephone"
            keyboardType="number-pad"
            maxLength={PHONE_DIGITS}
            editable={!props.saving}
          />
        </View>
      ) : null}
    </View>
  );
}

function NotificationFields(props: CallOutcomeFieldsProps) {
  const { theme } = useAppearance();
  return (
    <View style={[styles.panel, { borderColor: theme.colors.border }]}>
      <ToggleRow
        label="Send SMS (optional)"
        value={props.sendSms}
        disabled={props.saving}
        onChange={props.onSendSmsChange}
      />
      <ToggleRow
        label="Send Email"
        value={props.sendEmail}
        disabled={props.saving}
        onChange={props.onSendEmailChange}
      />
    </View>
  );
}

function ToggleRow(props: {
  label: string;
  value: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  const { theme } = useAppearance();
  return (
    <View style={styles.toggleRow}>
      <Text style={[styles.toggleLabel, { color: theme.colors.text }]}>{props.label}</Text>
      <Switch
        accessibilityLabel={props.label}
        value={props.value}
        disabled={props.disabled}
        onValueChange={props.onChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: mobileRadius.md,
    padding: mobileSpacing.md,
    gap: mobileSpacing.sm,
  },
  toggleRow: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: mobileSpacing.md,
  },
  toggleLabel: { ...mobileTextStyles.body, fontWeight: '600' },
  fields: { gap: mobileSpacing.sm },
});

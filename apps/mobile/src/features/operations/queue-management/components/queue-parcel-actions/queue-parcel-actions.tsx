import { Text, View } from 'react-native';
import { AppButton, AppInput, AppSelectField } from '@mobile/components/ui/mobile';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { useQueueParcelActions } from '../../hooks/use-queue-parcel-actions';

export function QueueParcelActions({
  parcelId,
  queueId,
  holdComment,
  expectedPickerStaffId,
  onSaved,
  receiverOnly = false,
}: {
  parcelId: string;
  queueId?: string;
  holdComment?: string | null;
  expectedPickerStaffId?: string | null;
  onSaved: () => void;
  receiverOnly?: boolean;
}) {
  const actions = useQueueParcelActions(parcelId, onSaved, queueId, expectedPickerStaffId);
  const { theme } = useAppearance();
  const { busy, mode } = actions;
  return (
    <View style={{ gap: 8 }}>
      {holdComment ? (
        <Text style={{ color: theme.colors.danger, fontWeight: '700' }}>
          On hold · {holdComment}
        </Text>
      ) : null}
      {!mode ? (
        <>
          {!receiverOnly && actions.canAssign ? (
            <AppButton
              title="Update shelf picker"
              variant="plain"
              onPress={() => actions.open('shelf')}
            />
          ) : null}
          {actions.canSetReceiver ? (
            <AppButton
              title="Add or change second receiver"
              variant="plain"
              onPress={() => actions.open('receiver')}
            />
          ) : null}
          {actions.canHold ? (
            <AppButton
              title={holdComment ? 'Resume ticket' : 'Place on hold'}
              variant="plain"
              disabled={busy}
              onPress={() => (holdComment ? void actions.setHold(null) : actions.open('hold'))}
            />
          ) : null}
        </>
      ) : null}
      {mode === 'shelf' ? (
        <>
          <AppSelectField
            label="Shelf picker"
            value={actions.staffId}
            onValueChange={actions.setStaffId}
            options={actions.staff.map((staff) => ({ value: staff.id, label: staff.fullname }))}
            loading={busy}
            placeholder="Select staff"
          />
          <AppButton
            title="Save shelf picker"
            onPress={() => void actions.assign()}
            disabled={!actions.staffId || busy}
          />
        </>
      ) : null}
      {mode === 'receiver' ? (
        <>
          <AppInput
            accessibilityLabel="Second receiver telephone"
            placeholder="Second receiver telephone"
            keyboardType="phone-pad"
            value={actions.telephone}
            onChangeText={actions.changePhone}
            editable={!busy}
          />
          <AppButton
            title="Find customer"
            variant="secondary"
            onPress={() => void actions.lookup()}
            disabled={actions.telephone.length !== 10 || busy}
          />
          {actions.lookupComplete ? (
            <>
              <AppInput
                accessibilityLabel="Second receiver name"
                placeholder="Second receiver name"
                value={actions.name}
                onChangeText={actions.setName}
                editable={!busy}
              />
              <AppButton
                title="Save second receiver"
                onPress={() => void actions.saveReceiver()}
                disabled={!actions.name.trim() || busy}
              />
            </>
          ) : null}
        </>
      ) : null}
      {mode === 'hold' ? (
        <>
          <AppInput
            accessibilityLabel="Hold comment"
            placeholder="Why is this ticket on hold?"
            value={actions.comment}
            onChangeText={actions.setComment}
            multiline
            maxLength={500}
            editable={!busy}
          />
          <AppButton
            title="Hold ticket"
            disabled={!actions.comment.trim() || busy}
            onPress={() => void actions.setHold(actions.comment.trim())}
          />
        </>
      ) : null}
      {mode ? (
        <AppButton title="Cancel" variant="plain" disabled={busy} onPress={actions.close} />
      ) : null}
    </View>
  );
}

import { View } from 'react-native';
import { AppText, Button, SelectField, TextField } from '@mobile/components/ui/v2';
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
  const { busy, mode } = actions;
  return (
    <View style={{ gap: 8 }}>
      {holdComment ? (
        <AppText variant="subhead" tone="danger" weight="700">
          On hold · {holdComment}
        </AppText>
      ) : null}
      {!mode ? (
        <>
          {!receiverOnly && actions.canAssign ? (
            <Button
              title="Update shelf picker"
              variant="ghost"
              onPress={() => actions.open('shelf')}
            />
          ) : null}
          {actions.canSetReceiver ? (
            <Button
              title="Add or change second receiver"
              variant="ghost"
              onPress={() => actions.open('receiver')}
            />
          ) : null}
          {actions.canHold ? (
            <Button
              title={holdComment ? 'Resume ticket' : 'Place on hold'}
              variant="ghost"
              disabled={busy}
              onPress={() => (holdComment ? void actions.setHold(null) : actions.open('hold'))}
            />
          ) : null}
        </>
      ) : null}
      {mode === 'shelf' ? (
        <>
          <SelectField
            label="Shelf picker"
            value={actions.staffId}
            onChange={actions.setStaffId}
            options={actions.staff.map((staff) => ({ value: staff.id, label: staff.fullname }))}
            loading={busy}
            placeholder="Select staff"
          />
          <Button
            title="Save shelf picker"
            onPress={() => void actions.assign()}
            disabled={!actions.staffId || busy}
          />
        </>
      ) : null}
      {mode === 'receiver' ? (
        <>
          <TextField
            accessibilityLabel="Second receiver telephone"
            placeholder="Second receiver telephone"
            keyboardType="phone-pad"
            value={actions.telephone}
            onChangeText={actions.changePhone}
            editable={!busy}
          />
          <Button
            title="Find customer"
            variant="secondary"
            onPress={() => void actions.lookup()}
            disabled={actions.telephone.length !== 10 || busy}
          />
          {actions.lookupComplete ? (
            <>
              <TextField
                accessibilityLabel="Second receiver name"
                placeholder="Second receiver name"
                value={actions.name}
                onChangeText={actions.setName}
                editable={!busy}
              />
              <Button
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
          <TextField
            accessibilityLabel="Hold comment"
            placeholder="Why is this ticket on hold?"
            value={actions.comment}
            onChangeText={actions.setComment}
            multiline
            maxLength={500}
            editable={!busy}
          />
          <Button
            title="Hold ticket"
            disabled={!actions.comment.trim() || busy}
            onPress={() => void actions.setHold(actions.comment.trim())}
          />
        </>
      ) : null}
      {mode ? (
        <Button title="Cancel" variant="ghost" disabled={busy} onPress={actions.close} />
      ) : null}
    </View>
  );
}

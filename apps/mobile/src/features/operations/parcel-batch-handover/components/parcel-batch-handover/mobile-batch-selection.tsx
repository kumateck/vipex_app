import { AppText, Button, Card, SelectField, TextField } from '@mobile/components/ui/v2';
import { MAX_BATCH_PARCELS } from '@/shared/shipments/parcel-batch-handover';
import { formatBatchAmount } from '@/features/operations/parcel-batch-handover/utils';
import type { useMobileBatchHandover } from '../../hooks';
import { MobileBatchChannel } from './mobile-batch-channel';
import { MobileBatchSearchResults } from './mobile-batch-search-results';

export function MobileBatchSelection({
  flow,
  whatsappAvailable,
}: {
  flow: ReturnType<typeof useMobileBatchHandover>;
  whatsappAvailable: boolean;
}) {
  return (
    <>
      <Card>
        <TextField
          label="Receiver telephone"
          accessibilityLabel="Receiver telephone"
          keyboardType="phone-pad"
          maxLength={40}
          value={flow.draft}
          onChangeText={flow.setDraft}
          editable={!flow.busy}
          returnKeyType="search"
          onSubmitEditing={() => void flow.search()}
        />
        <Button
          title="Find parcels"
          disabled={!flow.draft.trim() || flow.busy}
          onPress={() => void flow.search()}
        />
      </Card>
      <MobileBatchSearchResults flow={flow} />
      {flow.page?.rows.length ? (
        <Card>
          <AppText variant="subhead">
            {flow.selected.length} selected · Choose 2–{MAX_BATCH_PARCELS} parcels
            {flow.totalPsw > 0 ? ` · Amount due ${formatBatchAmount(flow.totalPsw)}` : ''}
          </AppText>
          {flow.needsAssociate ? (
            <SelectField
              label="Parcel associate for unassigned parcels"
              value={flow.associateId}
              options={flow.page.staff.map(({ id, name }) => ({ value: id, label: name }))}
              onChange={flow.setAssociateId}
              disabled={flow.busy}
            />
          ) : null}
          {flow.needsAssociate && !flow.page.staff.length ? (
            <AppText variant="subhead" tone="danger">
              No active staff available for this selection.
            </AppText>
          ) : null}
          {flow.selected.length >= 2 ? (
            <MobileBatchChannel
              available={whatsappAvailable}
              channel={flow.channel}
              disabled={flow.busy}
              onChange={flow.setChannel}
            />
          ) : null}
          <Button
            title="Send one OTP"
            disabled={flow.busy || !flow.readyToSend}
            onPress={() => void flow.sendOtp()}
          />
        </Card>
      ) : null}
    </>
  );
}

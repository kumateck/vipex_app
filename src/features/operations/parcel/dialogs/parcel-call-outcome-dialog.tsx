import { useId, useRef } from 'react';
import { ParcelPickupOffice } from '@/features/operations/parcel-receiving-office';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PHONE_DIGITS, limitPhoneDigits } from '@/lib/phone';
import {
  CALL_RESPONSE_MAX_LENGTH,
  CALL_RESULT_LABELS,
  type CallResult,
} from '@/shared/shipments/call-center-attempt';
import type { useParcelCallOutcome } from '../hooks/use-parcel-call-outcome';
import { ParcelCallNotificationFields } from '../components/parcel-status/parcel-call-notification-fields';
import { ParcelMainReceiverFields } from '../components/parcel-status/parcel-main-receiver-fields';
import { CallNextActionFields } from '../components/parcel-status/call-next-action-fields';
import { BulkCallSelectionSummary } from '../components/parcel-status/bulk-call-selection-summary';

type Props = ReturnType<typeof useParcelCallOutcome>['dialogProps'];
const callResultLabels = { ...CALL_RESULT_LABELS, picked: 'Answered' };

export function ParcelCallOutcomeDialog(props: Props) {
  const { selectedParcel, callResult, outcome, isSaving, canSetDisposition } = props;
  const picked = callResult === 'picked';
  const bulkCount = props.bulkRows.length;
  const saveReasonId = useId();
  const saveReason = isSaving ? null : props.saveBlocker;
  const callFieldsRef = useRef<HTMLFieldSetElement>(null);

  function keepBulkStatus(status: number) {
    props.onKeepBulkStatus(status);
    requestAnimationFrame(() => callFieldsRef.current?.focus());
  }

  return (
    <Dialog
      open={Boolean(selectedParcel)}
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{bulkCount ? 'Record bulk call outcome' : 'Record call'}</DialogTitle>
          <DialogDescription>
            {bulkCount
              ? `${bulkCount} selected ${bulkCount === 1 ? 'parcel' : 'parcels'}`
              : `Booking ${selectedParcel?.bookingCode ?? ''}`}
          </DialogDescription>
        </DialogHeader>
        {bulkCount ? (
          <BulkCallSelectionSummary
            rows={props.bulkRows}
            mixedRouting={props.mixedRouting}
            onKeepStatus={keepBulkStatus}
          />
        ) : selectedParcel ? (
          <ParcelPickupOffice parcel={selectedParcel} />
        ) : null}
        {!props.mixedRouting ? (
          <fieldset
            ref={callFieldsRef}
            tabIndex={-1}
            disabled={isSaving}
            className="min-w-0 space-y-4"
          >
            <ChoiceButtons<CallResult>
              label="Call result"
              choices={callResultLabels}
              value={callResult}
              onChange={props.setCallResult}
            />
            {picked ? (
              <div className="space-y-2">
                <Label htmlFor="call-response">What did the customer say?</Label>
                <Textarea
                  id="call-response"
                  value={props.responseNote}
                  required
                  maxLength={CALL_RESPONSE_MAX_LENGTH}
                  onChange={(event) => props.setResponseNote(event.target.value)}
                />
              </div>
            ) : null}
            {callResult ? (
              <CallNextActionFields
                picked={picked}
                canSetDisposition={canSetDisposition}
                outcome={outcome}
                arrivalAction={props.arrivalAction}
                onOutcomeChange={props.setOutcome}
                onArrivalActionChange={props.setArrivalAction}
              />
            ) : null}
            {picked && canSetDisposition && outcome ? (
              <>
                {!bulkCount && selectedParcel ? (
                  <ParcelMainReceiverFields
                    parcel={selectedParcel}
                    change={props.mainReceiverChange}
                  />
                ) : null}
                {!bulkCount && outcome === 'pickup' && !props.mainReceiverChange.enabled ? (
                  <SecondReceiverFields {...props} />
                ) : null}
                <ParcelCallNotificationFields
                  sendSms={props.sendSms}
                  onSendSmsChange={props.setSendSms}
                  sendEmail={props.sendEmail}
                  onSendEmailChange={props.setSendEmail}
                  disabled={isSaving}
                />
              </>
            ) : null}
            {bulkCount ? (
              <div className="space-y-2 text-sm">
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="confirm-similar-call-outcomes"
                    checked={props.confirmedSimilar}
                    onCheckedChange={(checked) => props.setConfirmedSimilar(checked === true)}
                  />
                  <Label htmlFor="confirm-similar-call-outcomes">
                    I called each selected customer and confirmed the same result and next action.
                  </Label>
                </div>
                {(!picked && props.arrivalAction === 'send_sms') || (picked && props.sendSms) ? (
                  <p>Saving can send up to {bulkCount} SMS messages to the main receivers.</p>
                ) : null}
              </div>
            ) : null}
          </fieldset>
        ) : null}
        {saveReason ? (
          <p id={saveReasonId} role="status" className="text-sm text-muted-foreground">
            {saveReason}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={props.onClose} disabled={isSaving}>
            {props.mixedRouting ? 'Back to parcel list' : 'Cancel'}
          </Button>
          <Button
            type="button"
            onClick={() => void props.onSave()}
            disabled={isSaving || Boolean(props.saveBlocker)}
            aria-describedby={saveReason ? saveReasonId : undefined}
          >
            {isSaving ? 'Saving…' : bulkCount ? 'Save bulk outcome' : 'Save call'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ChoiceButtons<T extends string>({
  label,
  choices,
  value,
  onChange,
}: {
  label: string;
  choices: Partial<Record<T, string>>;
  value: T | null;
  onChange: (choice: T) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(choices) as T[]).map((key) => (
          <Button
            key={key}
            type="button"
            aria-pressed={value === key}
            variant={value === key ? 'default' : 'outline'}
            onClick={() => onChange(key)}
          >
            {choices[key]}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

function SecondReceiverFields(props: Props) {
  return (
    <div className="space-y-3 rounded-md border p-3">
      <div className="flex items-center gap-3">
        <Checkbox
          id="use-second-receiver"
          checked={props.useSecondReceiver}
          onCheckedChange={(value) => props.setUseSecondReceiver(value === true)}
        />
        <Label htmlFor="use-second-receiver">Use second receiver</Label>
      </div>
      {props.useSecondReceiver ? (
        <>
          <Label htmlFor="second-receiver-name">Second receiver name</Label>
          <Input
            id="second-receiver-name"
            value={props.secondReceiverName}
            onChange={(event) => props.setSecondReceiverName(event.target.value)}
          />
          <Label htmlFor="second-receiver-phone">Second receiver telephone</Label>
          <Input
            id="second-receiver-phone"
            value={props.secondReceiverPhone}
            onChange={(event) => props.setSecondReceiverPhone(limitPhoneDigits(event.target.value))}
            inputMode="numeric"
            autoComplete="tel"
            maxLength={PHONE_DIGITS}
          />
        </>
      ) : null}
    </div>
  );
}

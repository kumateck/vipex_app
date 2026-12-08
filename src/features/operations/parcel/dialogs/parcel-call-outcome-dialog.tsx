import { ParcelPickupOffice } from '@/features/operations/parcel-receiving-office';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PHONE_DIGITS, limitPhoneDigits } from '@/lib/phone';
import {
  ARRIVAL_ACTION_LABELS,
  CALL_DISPOSITION_LABELS,
  IN_PROGRESS_CALL_DISPOSITION_LABELS,
  CALL_RESPONSE_MAX_LENGTH,
  CALL_RESULT_LABELS,
  type ArrivalAction,
  type CallDisposition,
  type CallResult,
} from '@/shared/shipments/call-center-attempt';
import type { useParcelCallOutcome } from '../hooks/use-parcel-call-outcome';
import { ParcelCallNotificationFields } from '../components/parcel-status/parcel-call-notification-fields';
import { ParcelMainReceiverFields } from '../components/parcel-status/parcel-main-receiver-fields';

type Props = ReturnType<typeof useParcelCallOutcome>['dialogProps'];

export function ParcelCallOutcomeDialog(props: Props) {
  const { selectedParcel, callResult, outcome, isSaving, canSetDisposition } = props;
  const picked = callResult === 'picked';
  const bulkCount = props.bulkRows.length;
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
        </DialogHeader>
        <fieldset disabled={isSaving} className="min-w-0 space-y-4">
          {bulkCount ? (
            <div className="space-y-2 text-sm">
              <p>
                Apply the same call result, note, and next action to {bulkCount} selected parcels.
              </p>
              <p className="break-words text-muted-foreground">
                {props.bulkRows.map((row) => row.bookingCode).join(', ')}
              </p>
              {props.mixedRouting ? (
                <p role="alert">Select parcels at the same stage of pickup or delivery.</p>
              ) : null}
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
          ) : selectedParcel ? (
            <div className="space-y-1 text-sm">
              <p>Booking {selectedParcel.bookingCode}</p>
              <ParcelPickupOffice parcel={selectedParcel} />
            </div>
          ) : null}
          <ChoiceButtons<CallResult>
            label="Call result"
            choices={CALL_RESULT_LABELS}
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
          {picked ? (
            <>
              <ChoiceButtons<CallDisposition>
                label={canSetDisposition ? 'Customer preference' : 'Next action'}
                choices={
                  canSetDisposition ? CALL_DISPOSITION_LABELS : IN_PROGRESS_CALL_DISPOSITION_LABELS
                }
                value={outcome}
                onChange={props.setOutcome}
              />
              {!bulkCount && canSetDisposition && outcome && selectedParcel ? (
                <ParcelMainReceiverFields
                  parcel={selectedParcel}
                  change={props.mainReceiverChange}
                />
              ) : null}
              {!bulkCount &&
              canSetDisposition &&
              outcome === 'pickup' &&
              !props.mainReceiverChange.enabled ? (
                <SecondReceiverFields {...props} />
              ) : null}
              {canSetDisposition && outcome ? (
                <ParcelCallNotificationFields
                  sendSms={props.sendSms}
                  onSendSmsChange={props.setSendSms}
                  sendEmail={props.sendEmail}
                  onSendEmailChange={props.setSendEmail}
                  disabled={isSaving}
                />
              ) : null}
            </>
          ) : null}
          {callResult && !picked ? (
            <ChoiceButtons<ArrivalAction>
              label="Next action"
              choices={
                canSetDisposition
                  ? ARRIVAL_ACTION_LABELS
                  : { follow_up: ARRIVAL_ACTION_LABELS.follow_up }
              }
              value={props.arrivalAction}
              onChange={props.setArrivalAction}
            />
          ) : null}
        </fieldset>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={props.onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void props.onSave()}
            disabled={isSaving || !props.canSave}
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

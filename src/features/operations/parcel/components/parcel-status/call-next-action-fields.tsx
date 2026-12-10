import { useId } from 'react';
import type { ArrivalAction, CallDisposition } from '@/shared/shipments/call-center-attempt';

type ActionChoice<T> = { value: T; label: string; description: string };

const followUp = {
  value: 'follow_up',
  label: 'Follow up later',
  description: 'Keep the call in your assigned queue for another call.',
} as const;

const pickupAndDelivery: ActionChoice<CallDisposition>[] = [
  {
    value: 'pickup',
    label: 'Customer will collect at the office',
    description: 'Set the parcel to Awaiting Pickup and close the call.',
  },
  {
    value: 'delivery',
    label: 'Customer requested home delivery',
    description: 'Send the parcel to Address Collection and close the call.',
  },
  followUp,
];

const deliveryInProgress: ActionChoice<CallDisposition>[] = [
  followUp,
  {
    value: 'keep_current',
    label: 'Close this call',
    description: 'Remove the call from your open queue and keep the current delivery status.',
  },
];

const unansweredBeforeDelivery: ActionChoice<ArrivalAction>[] = [
  followUp,
  {
    value: 'send_sms',
    label: 'Send arrival SMS and follow up',
    description: 'Send the receiver an arrival message and keep the call in your queue.',
  },
];

const unansweredInDelivery: ActionChoice<ArrivalAction>[] = [followUp];

export function CallNextActionFields({
  picked,
  canSetDisposition,
  outcome,
  arrivalAction,
  onOutcomeChange,
  onArrivalActionChange,
}: {
  picked: boolean;
  canSetDisposition: boolean;
  outcome: CallDisposition | null;
  arrivalAction: ArrivalAction | null;
  onOutcomeChange: (value: CallDisposition) => void;
  onArrivalActionChange: (value: ArrivalAction) => void;
}) {
  return picked ? (
    <ActionChoices
      choices={canSetDisposition ? pickupAndDelivery : deliveryInProgress}
      value={outcome}
      onChange={onOutcomeChange}
    />
  ) : (
    <ActionChoices
      choices={canSetDisposition ? unansweredBeforeDelivery : unansweredInDelivery}
      value={arrivalAction}
      onChange={onArrivalActionChange}
    />
  );
}

function ActionChoices<T extends string>({
  choices,
  value,
  onChange,
}: {
  choices: ActionChoice<T>[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Next action</legend>
      {choices.map((choice) => (
        <label
          key={choice.value}
          className="flex items-start gap-3 rounded-md border p-3 text-sm has-checked:border-primary has-checked:bg-muted"
        >
          <input
            type="radio"
            name={name}
            value={choice.value}
            aria-labelledby={`${name}-${choice.value}-label`}
            aria-describedby={`${name}-${choice.value}-description`}
            checked={value === choice.value}
            onChange={() => onChange(choice.value)}
            className="mt-0.5 size-4 shrink-0 accent-primary"
          />
          <span>
            <span id={`${name}-${choice.value}-label`} className="block font-medium">
              {choice.label}
            </span>
            <span
              id={`${name}-${choice.value}-description`}
              className="block text-muted-foreground"
            >
              {choice.description}
            </span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

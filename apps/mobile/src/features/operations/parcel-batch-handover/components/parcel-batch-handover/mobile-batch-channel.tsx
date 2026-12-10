import type { BatchHandoverChannel } from '@/shared/shipments/parcel-batch-handover';
import { SelectField } from '@mobile/components/ui/v2';

const CHANNELS = [
  { value: 'sms', label: 'SMS' },
  { value: 'whatsapp', label: 'WhatsApp' },
];

export function MobileBatchChannel({
  available,
  channel,
  disabled,
  onChange,
}: {
  available: boolean;
  channel: BatchHandoverChannel;
  disabled: boolean;
  onChange: (channel: BatchHandoverChannel) => void;
}) {
  return available ? (
    <SelectField
      label="Send the OTP by"
      value={channel}
      options={CHANNELS}
      disabled={disabled}
      onChange={(value) => onChange(value === 'whatsapp' ? 'whatsapp' : 'sms')}
    />
  ) : null;
}

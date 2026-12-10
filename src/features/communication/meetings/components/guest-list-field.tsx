import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

type Props = {
  value: string;
  onChange: (value: string) => void;
  count: number;
  disabled?: boolean;
};

/** Outside guests, one per line or comma separated: "Name", "email" or "Name <email>". */
export function GuestListField({ value, onChange, count, disabled }: Props) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor="meeting-guests">Outside guests</Label>
      <Textarea
        id="meeting-guests"
        rows={3}
        value={value}
        disabled={disabled}
        placeholder={'Kwame Asante <kwame@example.com>\nabena@example.com'}
        onChange={(event) => onChange(event.target.value)}
      />
      <p className="text-muted-foreground text-xs">
        {count
          ? `${count} guest${count === 1 ? '' : 's'}. Each gets a personal link to share with them.`
          : 'People without a ViPex account. Each gets a personal link.'}
      </p>
    </div>
  );
}

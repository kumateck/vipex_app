import { DatePicker } from '@/components/ui/date-picker';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { recurrenceLabel, type MeetingRecurrence } from '@/shared/meetings/recurrence';

type Props = {
  recurrence: MeetingRecurrence;
  until: Date | undefined;
  startsAt: Date | undefined;
  onRecurrenceChange: (value: MeetingRecurrence) => void;
  onUntilChange: (value: Date | undefined) => void;
};

const RULES: MeetingRecurrence[] = ['daily', 'weekdays', 'weekly', 'monthly'];

/** Repeat rule and optional last date for a scheduled meeting; the link stays the same. */
export function MeetingRepeatField({
  recurrence,
  until,
  startsAt,
  onRecurrenceChange,
  onUntilChange,
}: Props) {
  return (
    <div className="space-y-2">
      <Label htmlFor="meeting-repeat">Repeat</Label>
      <Select
        value={recurrence}
        onValueChange={(value) => onRecurrenceChange(value as MeetingRecurrence)}
      >
        <SelectTrigger id="meeting-repeat" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">Does not repeat</SelectItem>
          {RULES.map((rule) => (
            <SelectItem key={rule} value={rule}>
              {recurrenceLabel(rule, startsAt ?? null)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {recurrence === 'none' ? null : (
        <div className="space-y-1">
          <DatePicker
            date={until}
            onDateChange={onUntilChange}
            placeholder="Repeats with no end date"
          />
          <p className="text-muted-foreground text-xs">
            Everyone uses the same link each time. Ending a meeting schedules the next one.
          </p>
        </div>
      )}
    </div>
  );
}

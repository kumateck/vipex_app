import { Button } from '@/components/ui/button';
import { DateTimePicker } from '@/components/ui/date-time-picker';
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
import { Switch } from '@/components/ui/switch';
import { MeetingRepeatField } from '../components/meeting-repeat-field';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ColleaguePicker } from '../components/colleague-picker';
import { GuestListField } from '../components/guest-list-field';
import { useMeetingForm } from '../hooks/use-meeting-form';
import type { MeetingDetail } from '../types/meeting.types';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meeting?: MeetingDetail | null;
  onSaved: (meeting: MeetingDetail) => void;
};

const DURATIONS = [15, 30, 45, 60, 90, 120];

/** New meeting (details and people), or edit an existing meeting's details. */
export function MeetingFormDialog({ open, onOpenChange, meeting, onSaved }: Props) {
  const form = useMeetingForm({ meeting, onSaved });
  const { values, set } = form;
  const canReschedule = !meeting || meeting.status === 'scheduled';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{form.editing ? 'Edit meeting' : 'New meeting'}</DialogTitle>
          <DialogDescription>
            Anyone you invite joins straight in. Others who open the link wait for you to let them
            in.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="meeting-title">Title</Label>
            <Input
              id="meeting-title"
              value={values.title}
              maxLength={160}
              onChange={(event) => set('title', event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="meeting-description">Description</Label>
            <Textarea
              id="meeting-description"
              rows={2}
              value={values.description}
              maxLength={2000}
              onChange={(event) => set('description', event.target.value)}
            />
          </div>
          {canReschedule ? (
            <div className="space-y-2">
              <Label>When</Label>
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                value={values.timing}
                onValueChange={(next) => next && set('timing', next as 'now' | 'scheduled')}
              >
                <ToggleGroupItem value="now">Start now</ToggleGroupItem>
                <ToggleGroupItem value="scheduled">Schedule</ToggleGroupItem>
              </ToggleGroup>
              {values.timing === 'scheduled' ? (
                <DateTimePicker
                  value={values.startsAt}
                  onChange={(value) => set('startsAt', value)}
                  minuteStep={5}
                  minDateTime={new Date()}
                  placeholder="Choose date and time"
                />
              ) : null}
            </div>
          ) : null}
          {values.timing === 'scheduled' ? (
            <MeetingRepeatField
              recurrence={values.recurrence}
              until={values.recurrenceUntil}
              startsAt={values.startsAt}
              onRecurrenceChange={(value) => set('recurrence', value)}
              onUntilChange={(value) => set('recurrenceUntil', value)}
            />
          ) : null}
          <div className="space-y-2">
            <Label>Length</Label>
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              className="flex-wrap"
              value={String(values.durationMinutes)}
              onValueChange={(next) => next && set('durationMinutes', Number(next))}
            >
              {DURATIONS.map((minutes) => (
                <ToggleGroupItem key={minutes} value={String(minutes)}>
                  {minutes < 60 ? `${minutes} min` : `${minutes / 60} h`}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          {form.editing ? null : (
            <>
              <div className="space-y-1.5">
                <Label>Colleagues</Label>
                <ColleaguePicker
                  value={values.inviteeUserIds}
                  onChange={(next) => set('inviteeUserIds', next)}
                />
              </div>
              <GuestListField
                value={values.guestText}
                onChange={(value) => set('guestText', value)}
                count={form.guests.length}
                disabled={!values.allowGuests}
              />
            </>
          )}
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="meeting-allow-guests" className="font-normal">
              Allow outside guests
            </Label>
            <Switch
              id="meeting-allow-guests"
              checked={values.allowGuests}
              onCheckedChange={(checked) => set('allowGuests', checked)}
            />
          </div>
        </div>
        <DialogFooter>
          {form.problem ? (
            <p className="text-muted-foreground mr-auto self-center text-xs">{form.problem}</p>
          ) : null}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={Boolean(form.problem) || form.saving}
            onClick={() => void form.submit()}
          >
            {form.saving ? 'Saving…' : form.editing ? 'Save' : 'Create meeting'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

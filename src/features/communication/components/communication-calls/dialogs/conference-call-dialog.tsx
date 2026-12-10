import { Phone, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { GroupInviteePicker } from '../../../group-chat/components/group-invitee-picker';
import { MAX_CONFERENCE_INVITEES, useConferenceCall } from '../hooks/use-conference-call';

type Props = { open: boolean; onOpenChange: (open: boolean) => void };

/** "New call": choose colleagues and ring them together, without creating a group chat. */
export function ConferenceCallDialog({ open, onOpenChange }: Props) {
  const state = useConferenceCall(() => onOpenChange(false));
  const count = state.selected.length;
  const hint = state.busyInCall
    ? 'Leave your current call first.'
    : state.tooMany
      ? `Choose at most ${MAX_CONFERENCE_INVITEES} colleagues.`
      : count
        ? `${count} colleague${count > 1 ? 's' : ''} will be rung.`
        : 'Choose who to call.';
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New call</DialogTitle>
          <DialogDescription>
            Ring several colleagues at once. No group chat is created.
          </DialogDescription>
        </DialogHeader>
        <ToggleGroup
          type="single"
          variant="outline"
          aria-label="Call type"
          value={state.callType}
          onValueChange={(value) => value && state.setCallType(value as 'audio' | 'video')}
          className="justify-start"
        >
          <ToggleGroupItem value="audio" aria-label="Audio call">
            <Phone className="size-4" aria-hidden="true" />
            Audio
          </ToggleGroupItem>
          <ToggleGroupItem value="video" aria-label="Video call">
            <Video className="size-4" aria-hidden="true" />
            Video
          </ToggleGroupItem>
        </ToggleGroup>
        <GroupInviteePicker selected={state.selected} onChange={state.setSelected} />
        <DialogFooter className="items-center gap-2 sm:justify-between">
          <p className="text-muted-foreground text-sm" role="status">
            {hint}
          </p>
          <Button disabled={!state.canStart} onClick={state.start}>
            {state.callType === 'video' ? (
              <Video className="size-4" aria-hidden="true" />
            ) : (
              <Phone className="size-4" aria-hidden="true" />
            )}
            {state.starting ? 'Calling…' : 'Call'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

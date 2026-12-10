import { CalendarClock, Link2, PhoneCall, Plus, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type Props = {
  disabled: boolean;
  onShareLink: () => void;
  onRecordVideo: () => void;
  onStartCall: () => void;
  onScheduleMeeting: () => void;
};

/** ViPex extras that Dodo has no button for: links, video notes, call and meeting bubbles. */
export function ComposerMoreMenu(props: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground rounded-full"
          aria-label="More message options"
          title="More"
          disabled={props.disabled}
        >
          <Plus aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuItem onClick={props.onShareLink}>
          <Link2 aria-hidden />
          Share a link
        </DropdownMenuItem>
        <DropdownMenuItem onClick={props.onRecordVideo}>
          <Video aria-hidden />
          Record video
        </DropdownMenuItem>
        <DropdownMenuItem onClick={props.onStartCall}>
          <PhoneCall aria-hidden />
          Start call bubble
        </DropdownMenuItem>
        <DropdownMenuItem onClick={props.onScheduleMeeting}>
          <CalendarClock aria-hidden />
          Schedule meeting
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

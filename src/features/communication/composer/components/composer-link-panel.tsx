import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import type { ComposerMessageKind } from '../../components/communication-chat-thread-detail/types/communication-chat-thread-detail.types';

type Props = {
  messageKind: ComposerMessageKind;
  onMessageKindChange: (value: ComposerMessageKind) => void;
  mediaUrl: string;
  onMediaUrlChange: (value: string) => void;
  mediaLabel: string;
  onMediaLabelChange: (value: string) => void;
  disabled: boolean;
  onClose: () => void;
};

/** Share a hosted file or media link (the message text becomes its caption). */
export function ComposerLinkPanel(props: Props) {
  return (
    <div className="bg-card grid gap-2 rounded-xl border p-2 sm:grid-cols-[9rem_1fr_1fr_auto]">
      <Select
        value={props.messageKind === 'text' ? 'file' : props.messageKind}
        onValueChange={(value) => props.onMessageKindChange(value as ComposerMessageKind)}
      >
        <SelectTrigger aria-label="Link type">
          <SelectValue placeholder="Type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="image">Image</SelectItem>
          <SelectItem value="video">Video</SelectItem>
          <SelectItem value="audio">Audio</SelectItem>
          <SelectItem value="file">File</SelectItem>
        </SelectContent>
      </Select>
      <Input
        aria-label="Link address"
        placeholder="https://…"
        value={props.mediaUrl}
        onChange={(event) => props.onMediaUrlChange(event.target.value)}
        disabled={props.disabled}
      />
      <Input
        aria-label="Link label"
        placeholder="Label (optional)"
        value={props.mediaLabel}
        onChange={(event) => props.onMediaLabelChange(event.target.value)}
        disabled={props.disabled}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Close link"
        onClick={props.onClose}
      >
        <X aria-hidden />
      </Button>
    </div>
  );
}

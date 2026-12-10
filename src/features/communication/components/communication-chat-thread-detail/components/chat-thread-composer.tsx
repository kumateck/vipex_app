import { useId, type RefObject } from 'react';
import { Paperclip, SendHorizontal, Smile } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { CommunicationMessage } from '../../../api/communication.api';
import {
  ComposerAttachmentTray,
  ComposerContextBanner,
  ComposerDropOverlay,
  ComposerEmojiPicker,
  ComposerLinkPanel,
  ComposerMentionMenu,
  ComposerMoreMenu,
  ComposerVoiceRow,
  mentionOptionId,
  useComposerSurface,
} from '../../../composer';
import { ATTACHMENT_ACCEPT } from '../../../composer/utils/attachment-files';
import type {
  ComposerMessageKind,
  MentionSuggestion,
} from '../types/communication-chat-thread-detail.types';
import { getDisplayNameForUser } from '../utils/communication-chat-thread-detail-message';

type ChatThreadComposerProps = {
  normalizedThreadId: string;
  currentUserId: string;
  replyToMessage: CommunicationMessage | null;
  setReplyToMessage: (message: CommunicationMessage | null) => void;
  editingMessage: CommunicationMessage | null;
  setEditingMessage: (message: CommunicationMessage | null) => void;
  usersById: Map<string, { fullname?: string | null; email?: string | null }>;
  showMediaComposer: boolean;
  setShowMediaComposer: (value: boolean) => void;
  messageKind: ComposerMessageKind;
  setMessageKind: (value: ComposerMessageKind) => void;
  mediaUrl: string;
  setMediaUrl: (value: string) => void;
  mediaLabel: string;
  setMediaLabel: (value: string) => void;
  isSendingMessage: boolean;
  /** Kept for the page contract; the v2 composer opens its own multi-file picker. */
  openFilePicker: (accept: string) => void;
  onOpenCallDialog: () => void;
  onOpenMeetingDialog: () => void;
  /** Kept for the page contract; voice notes are recorded inline in the v2 composer. */
  onRecordAudio: () => void;
  onRecordVideo: () => void;
  isMentionMenuOpen: boolean;
  mentionSuggestions: MentionSuggestion[];
  activeMentionIndex: number;
  insertMentionSuggestion: (suggestion: MentionSuggestion) => void;
  composerInputRef: RefObject<HTMLTextAreaElement | null>;
  newMessage: string;
  setComposerCaret: (value: number) => void;
  onMessageInputChange: (value: string) => void;
  onInputBlur: () => void;
  onInputKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  canSendMessage: boolean;
  onSendMessage: () => void;
  isPreparingRecording: boolean;
};

function senderLabel(props: ChatThreadComposerProps, message: CommunicationMessage) {
  if (message.senderUserId === props.currentUserId) return 'You';
  const fallback = message.senderName?.trim() || 'message';
  return message.senderUserId
    ? getDisplayNameForUser(props.usersById, message.senderUserId, fallback)
    : fallback;
}

/** The Workplace composer: voice row, tray, reply/edit strip, pill input and round send. */
export function ChatThreadComposer(props: ChatThreadComposerProps) {
  const id = useId();
  const listId = `${id}-mentions`;
  const isMediaMode = props.messageKind !== 'text';
  const surface = useComposerSurface({
    threadId: props.normalizedThreadId,
    disabled: !props.normalizedThreadId || props.isPreparingRecording,
    canAttach: !props.editingMessage,
    value: props.newMessage,
    onChange: props.onMessageInputChange,
    setCaret: props.setComposerCaret,
    inputRef: props.composerInputRef,
  });
  const { attachments, voice, transfer, locked } = surface;
  const ready = props.canSendMessage && !locked && !props.isSendingMessage;
  const activeMention = props.isMentionMenuOpen
    ? props.mentionSuggestions[props.activeMentionIndex]
    : undefined;
  const closeLink = () => {
    props.setMessageKind('text');
    props.setShowMediaComposer(false);
  };
  const trackCaret = (target: HTMLTextAreaElement) =>
    props.setComposerCaret(target.selectionStart ?? target.value.length);

  return (
    <form
      aria-label="Message composer"
      className="bg-chat-panel relative z-20 shrink-0 space-y-2 border-t px-2 pt-2 pb-3 sm:px-4"
      data-dragging={transfer.dragging}
      {...transfer.handlers}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && surface.emojiOpen) surface.setEmojiOpen(false);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) props.onSendMessage();
      }}
    >
      {transfer.dragging ? <ComposerDropOverlay /> : null}
      <ComposerAttachmentTray
        items={attachments.items}
        disabled={locked}
        onRemove={attachments.remove}
        onRetry={attachments.retry}
      />
      {props.showMediaComposer ? (
        <ComposerLinkPanel
          messageKind={props.messageKind}
          onMessageKindChange={props.setMessageKind}
          mediaUrl={props.mediaUrl}
          onMediaUrlChange={props.setMediaUrl}
          mediaLabel={props.mediaLabel}
          onMediaLabelChange={props.setMediaLabel}
          disabled={props.isSendingMessage}
          onClose={closeLink}
        />
      ) : null}
      {props.editingMessage ? (
        <ComposerContextBanner
          mode="edit"
          title="Editing message"
          preview={props.editingMessage.body?.trim() || '(attachment)'}
          onCancel={() => {
            props.setEditingMessage(null);
            props.onMessageInputChange('');
          }}
        />
      ) : props.replyToMessage ? (
        <ComposerContextBanner
          mode="reply"
          title={`Replying to ${senderLabel(props, props.replyToMessage)}`}
          preview={props.replyToMessage.body?.trim() || '(attachment)'}
          onCancel={() => props.setReplyToMessage(null)}
        />
      ) : null}

      <ComposerVoiceRow voice={voice} disabled={locked || !!props.editingMessage}>
        <ComposerMoreMenu
          disabled={locked}
          onShareLink={() => {
            props.setShowMediaComposer(true);
            if (props.messageKind === 'text') props.setMessageKind('file');
          }}
          onRecordVideo={props.onRecordVideo}
          onStartCall={props.onOpenCallDialog}
          onScheduleMeeting={props.onOpenMeetingDialog}
        />
      </ComposerVoiceRow>

      <div className="flex items-end gap-2">
        <input
          ref={surface.fileInputRef}
          type="file"
          multiple
          accept={ATTACHMENT_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-label="Choose attachments"
          onChange={(event) => surface.onPickFiles(event.currentTarget.files)}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-muted-foreground mb-0.5 rounded-full"
          aria-label="Attach files"
          title="Attach files"
          disabled={locked || !!props.editingMessage}
          onClick={surface.openFilePicker}
        >
          <Paperclip aria-hidden />
        </Button>

        <div
          className={cn(
            'bg-background relative flex min-w-0 flex-1 items-end gap-1 rounded-3xl border px-1.5 py-1',
            'focus-within:border-ring focus-within:ring-ring/40 transition-[box-shadow] focus-within:ring-[3px]',
          )}
        >
          {surface.emojiOpen ? <ComposerEmojiPicker onPick={surface.insertEmoji} /> : null}
          {props.isMentionMenuOpen ? (
            <ComposerMentionMenu
              id={listId}
              suggestions={props.mentionSuggestions}
              activeIndex={props.activeMentionIndex}
              onPick={props.insertMentionSuggestion}
            />
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground mb-0.5 shrink-0 rounded-full"
            aria-label="Emoji"
            aria-pressed={surface.emojiOpen}
            disabled={locked}
            onClick={() => surface.setEmojiOpen(!surface.emojiOpen)}
          >
            <Smile aria-hidden />
          </Button>
          <span id={`${id}-hint`} className="sr-only">
            Enter to send, Shift+Enter for a new line
          </span>
          <textarea
            ref={props.composerInputRef}
            rows={1}
            aria-label="Message"
            aria-describedby={`${id}-hint`}
            aria-autocomplete="list"
            aria-controls={props.isMentionMenuOpen ? listId : undefined}
            aria-expanded={props.isMentionMenuOpen}
            aria-activedescendant={
              activeMention ? mentionOptionId(listId, activeMention) : undefined
            }
            placeholder={isMediaMode ? 'Add a caption' : 'Type a message'}
            value={props.newMessage}
            disabled={locked}
            onChange={(event) => {
              props.onMessageInputChange(event.target.value);
              trackCaret(event.target);
            }}
            onSelect={(event) => trackCaret(event.currentTarget)}
            onBlur={props.onInputBlur}
            onKeyDown={props.onInputKeyDown}
            className="placeholder:text-muted-foreground field-sizing-content max-h-36 min-h-9 min-w-0 flex-1 resize-none bg-transparent px-1 py-2 text-sm outline-none disabled:opacity-60"
          />
        </div>

        <Button
          type="submit"
          size="icon-lg"
          className="mb-0.5 size-11 rounded-full"
          aria-label={props.editingMessage ? 'Save edit' : 'Send message'}
          title={props.editingMessage ? 'Save edit' : 'Send message'}
          disabled={!ready}
        >
          <SendHorizontal aria-hidden />
        </Button>
      </div>
      <span className="sr-only" role="status">
        {transfer.announcement}
      </span>
    </form>
  );
}

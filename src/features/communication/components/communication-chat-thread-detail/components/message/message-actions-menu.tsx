import {
  CheckSquare,
  Copy,
  Flag,
  Forward,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Reply,
  Star,
  StarOff,
  Trash2,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { CommunicationMessage } from '../../../../api/communication.api';
import { useChatMessageContext } from '../../hooks/use-chat-message-context';
import { canReportMessage } from '../../../../moderation/utils/report-reasons';
import { forwardableMessage } from '../../utils/message-capabilities';

type MessageActionsMenuProps = {
  message: CommunicationMessage;
  isOwn: boolean;
  pinned: boolean;
  starred: boolean;
  canEditDelete: boolean;
  triggerClassName: string;
};

/** "More" menu: Pin, Star, Forward, Select, Copy, Edit/Delete own, Report others'. Keyboard operable. */
export function MessageActionsMenu({
  message,
  isOwn,
  pinned,
  starred,
  canEditDelete,
  triggerClassName,
}: MessageActionsMenuProps) {
  const context = useChatMessageContext();
  const hasText = Boolean(message.body?.trim());
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="More message actions" className={triggerClassName}>
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={isOwn ? 'end' : 'start'} className="w-52">
        <DropdownMenuItem onSelect={() => context.onReply(message)}>
          <Reply aria-hidden="true" /> Reply
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => context.onTogglePin(message)}>
          {pinned ? <PinOff aria-hidden="true" /> : <Pin aria-hidden="true" />}
          {context.sharedPins
            ? pinned
              ? 'Unpin for everyone'
              : 'Pin for everyone'
            : pinned
              ? 'Unpin message'
              : 'Pin message'}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => context.onToggleStar(message)}>
          {starred ? <StarOff aria-hidden="true" /> : <Star aria-hidden="true" />}
          {starred ? 'Unstar message' : 'Star message'}
        </DropdownMenuItem>
        {forwardableMessage(message) ? (
          <DropdownMenuItem onSelect={() => context.onForward([message])}>
            <Forward aria-hidden="true" /> Forward
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onSelect={() => context.onStartSelection(message)}>
          <CheckSquare aria-hidden="true" /> Select messages
        </DropdownMenuItem>
        {hasText ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => context.onCopyText([message])}>
              <Copy aria-hidden="true" /> Copy text
            </DropdownMenuItem>
          </>
        ) : null}
        {canEditDelete ? (
          <>
            <DropdownMenuSeparator />
            {hasText ? (
              <DropdownMenuItem onSelect={() => context.onEdit(message)}>
                <Pencil aria-hidden="true" /> Edit
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem variant="destructive" onSelect={() => context.onDelete(message)}>
              <Trash2 aria-hidden="true" /> Delete
            </DropdownMenuItem>
          </>
        ) : null}
        {canReportMessage(message, context.currentUserId) ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => context.onReport(message)}>
              <Flag aria-hidden="true" /> Report
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

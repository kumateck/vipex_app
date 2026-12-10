import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { StageTile } from '../hooks/use-call-stage-tiles';
import type { useCommunicationCallRoomData } from '../hooks/use-communication-call-room-data';
import { CallChatPanel } from './call-chat-panel';
import { CallPeoplePanel } from './call-people-panel';

/** Right-hand panel beside the stage: people in the call or the call's chat. */
export function CallSidePanel({
  panel,
  onClose,
  tiles,
  data,
  currentUserId,
}: {
  panel: 'people' | 'chat';
  onClose: () => void;
  tiles: StageTile[];
  data: ReturnType<typeof useCommunicationCallRoomData>;
  currentUserId: string;
}) {
  return (
    <aside className="bg-chat-panel border-chat-divider absolute inset-0 z-20 flex min-h-0 flex-col border-l sm:static sm:w-80 sm:shrink-0">
      <div className="border-chat-divider flex items-center justify-between border-b px-3 py-2">
        <h3 className="text-sm font-semibold">{panel === 'people' ? 'People' : 'Call chat'}</h3>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Close ${panel === 'people' ? 'people' : 'chat'}`}
          onClick={onClose}
        >
          <X className="size-4" aria-hidden="true" />
        </Button>
      </div>
      {panel === 'people' ? (
        <CallPeoplePanel tiles={tiles} />
      ) : (
        <CallChatPanel
          messages={data.callChatMessages}
          currentUserId={currentUserId}
          userLabelById={data.userLabelById}
          viewportRef={data.callChatViewportRef}
          input={data.callChatInput}
          setInput={data.setCallChatInput}
          sending={data.isSendingCallChatMessage}
          onSend={() => void data.onSendCallChatMessage()}
        />
      )}
    </aside>
  );
}

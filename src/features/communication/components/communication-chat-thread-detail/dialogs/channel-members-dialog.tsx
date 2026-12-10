import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DualListTransfer } from '@/components/ui/dual-list-transfer';
import type { CommunicationChannel } from '../../../api/communication.api';
import { useChannelMembers } from '../hooks/use-channel-members';

type ChannelMembersDialogProps = {
  channel: CommunicationChannel | null;
  onClose: () => void;
};

/** Add or remove members of a private text or voice channel. */
export function ChannelMembersDialog({ channel, onClose }: ChannelMembersDialogProps) {
  const { options, memberIds, setMemberIds, save, isSaving, isReady } = useChannelMembers(
    channel,
    onClose,
  );

  return (
    <Dialog open={Boolean(channel)} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Manage members{channel ? ` • ${channel.name}` : ''}</DialogTitle>
        </DialogHeader>

        <DualListTransfer
          items={options}
          selectedIds={memberIds}
          onSelectedIdsChange={setMemberIds}
          leftTitle="Not in channel"
          rightTitle="In channel"
          disabled={isSaving || !isReady}
        />

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => void save()} disabled={isSaving || !isReady}>
            {isSaving ? 'Saving…' : 'Save members'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

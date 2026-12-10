import { useState } from 'react';
import { Users } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { formatDate } from '@/lib/dates';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useGetGroupThreadQuery,
  useUpdateGroupThreadMutation,
  type GroupChange,
  type GroupDetails,
} from '../../api/communication-groups.api';
import { useGroupEditor } from '../hooks/use-group-editor';
import { GroupDetailsFields } from './group-details-fields';
import { GroupInviteePicker } from './group-invitee-picker';
import { GroupMembers } from './group-members';

export function GroupInfoPanel({
  threadId,
  open,
  onOpenChange,
}: {
  threadId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const query = useGetGroupThreadQuery(threadId, { skip: !open });
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md gap-0">
        <SheetHeader className="border-b">
          <SheetTitle>Group info</SheetTitle>
          <SheetDescription>Group profile, members and administrators.</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {query.isLoading ? <p role="status">Loading group…</p> : null}
          {query.isError ? (
            <Button variant="outline" onClick={() => void query.refetch()}>
              Could not load group. Retry
            </Button>
          ) : null}
          {open && query.currentData && !query.isError ? (
            <GroupInfo key={threadId} group={query.currentData} />
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function GroupInfo({ group }: { group: GroupDetails }) {
  const [mode, setMode] = useState<'view' | 'edit' | 'add'>('view');
  const [selected, setSelected] = useState<string[]>([]);
  const [removal, setRemoval] = useState<Extract<GroupChange, { type: 'remove' }> | null>(null);
  const [update, { isLoading }] = useUpdateGroupThreadMutation();
  const canManage = group.role === 'admin' || group.role === 'owner';
  const apply = async (change: GroupChange) => {
    try {
      await update({ id: group.id, change }).unwrap();
      setMode('view');
      setSelected([]);
      setRemoval(null);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not update the group.'));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <Avatar className="size-14">
          {group.photo ? <AvatarImage src={group.photo} alt="" /> : null}
          <AvatarFallback>
            <Users aria-hidden="true" className="size-5" />
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 break-words">
          <h3 className="text-base font-semibold">{group.name || 'Group'}</h3>
          <p className="text-muted-foreground text-xs">
            {group.locationId
              ? 'Location group'
              : group.branchId
                ? 'Branch group'
                : 'Company group'}
            {' · Created '}
            {formatDate(group.createdAt)}
          </p>
          {group.description ? (
            <p className="mt-2 whitespace-pre-wrap text-sm">{group.description}</p>
          ) : null}
        </div>
      </div>
      {canManage && mode === 'view' ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setMode('edit')}>
            Edit group info
          </Button>
          <Button onClick={() => setMode('add')}>Add members</Button>
        </div>
      ) : null}
      {canManage && mode === 'edit' ? (
        <EditGroup group={group} busy={isLoading} onCancel={() => setMode('view')} onSave={apply} />
      ) : null}
      {canManage && mode === 'add' ? (
        <div className="space-y-3">
          <GroupInviteePicker threadId={group.id} selected={selected} onChange={setSelected} />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setSelected([]);
                setMode('view');
              }}
            >
              Cancel
            </Button>
            <Button
              disabled={!selected.length || isLoading}
              onClick={() => void apply({ type: 'add', userIds: selected })}
            >
              Add selected
            </Button>
          </div>
        </div>
      ) : null}
      {removal ? (
        <div className="bg-muted space-y-2 rounded-lg p-3">
          <p className="text-sm">
            Remove {group.members.find((member) => member.id === removal.userId)?.name} from this
            group?
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setRemoval(null)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={isLoading} onClick={() => void apply(removal)}>
              Remove
            </Button>
          </div>
        </div>
      ) : null}
      <section aria-label="Group members">
        <h3 className="text-sm font-semibold">Members ({group.members.length})</h3>
        <GroupMembers
          group={group}
          busy={isLoading}
          onChange={(change) =>
            change.type === 'remove' ? setRemoval(change) : void apply(change)
          }
        />
      </section>
    </div>
  );
}

function EditGroup({
  group,
  busy,
  onCancel,
  onSave,
}: {
  group: GroupDetails;
  busy: boolean;
  onCancel: () => void;
  onSave: (change: GroupChange) => unknown;
}) {
  const editor = useGroupEditor(group);
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        void onSave({
          type: 'details',
          details: {
            name: editor.name.trim(),
            description: editor.description.trim(),
            photo: editor.photo,
          },
        });
      }}
    >
      <GroupDetailsFields editor={editor} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button disabled={busy || !editor.name.trim() || editor.isReadingPhoto}>
          Save details
        </Button>
      </div>
    </form>
  );
}

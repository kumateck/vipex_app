import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCreateCommunicationThreadMutation } from '../../api/communication.api';
import { useGroupEditor } from '../hooks/use-group-editor';
import { GroupDetailsFields } from './group-details-fields';
import { GroupInviteePicker } from './group-invitee-picker';

export function NewGroupPage() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string[]>([]);
  const [createGroup, { isLoading }] = useCreateCommunicationThreadMutation();
  const editor = useGroupEditor();

  const create = async () => {
    try {
      const thread = await createGroup({
        threadType: 'group',
        title: editor.name.trim(),
        description: editor.description.trim(),
        photo: editor.photo,
        participantUserIds: selected,
      }).unwrap();
      navigate(`/communication/chat/${thread.id}`);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not create the group.'));
    }
  };

  return (
    <section className="mx-auto w-full max-w-2xl space-y-6 p-5 md:p-8">
      <header>
        <h1 className="text-xl font-semibold">New group</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Add colleagues within your chat access.
        </p>
      </header>
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void create();
        }}
      >
        <GroupDetailsFields editor={editor} />
        <GroupInviteePicker selected={selected} onChange={setSelected} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" asChild>
            <Link to="/communication/chat">Cancel</Link>
          </Button>
          <Button
            disabled={isLoading || editor.isReadingPhoto || !editor.name.trim() || !selected.length}
          >
            {isLoading ? 'Creating…' : 'Create group'}
          </Button>
        </div>
      </form>
    </section>
  );
}

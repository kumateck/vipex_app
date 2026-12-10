import { useId } from 'react';
import { Camera, Users } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { useGroupEditor } from '../hooks/use-group-editor';

export function GroupDetailsFields({ editor }: { editor: ReturnType<typeof useGroupEditor> }) {
  const id = useId();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar className="size-14">
          {editor.photo ? <AvatarImage src={editor.photo} alt="Group photo" /> : null}
          <AvatarFallback>
            <Users className="size-5" aria-hidden="true" />
          </AvatarFallback>
        </Avatar>
        <Label htmlFor={`${id}-photo`} className="inline-flex cursor-pointer items-center gap-2">
          <Camera className="size-4" aria-hidden="true" /> Group photo
        </Label>
        <Input
          id={`${id}-photo`}
          className="max-w-60"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={editor.isReadingPhoto}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) void editor.selectPhoto(file);
          }}
        />
        {editor.photo ? (
          <Button type="button" variant="ghost" onClick={editor.clearPhoto}>
            Remove photo
          </Button>
        ) : null}
      </div>
      {editor.photoError ? (
        <p className="text-destructive text-sm" role="alert">
          {editor.photoError}
        </p>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor={`${id}-name`}>Group name</Label>
        <Input
          id={`${id}-name`}
          value={editor.name}
          onChange={(event) => editor.setName(event.target.value)}
          required
          maxLength={255}
          placeholder="e.g. Accra Dispatch"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-description`}>Description</Label>
        <Textarea
          id={`${id}-description`}
          value={editor.description}
          maxLength={1000}
          onChange={(event) => editor.setDescription(event.target.value)}
          placeholder="What is this group for?"
        />
      </div>
    </div>
  );
}

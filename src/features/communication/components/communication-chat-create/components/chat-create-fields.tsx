import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { asThreadType, type ChatCreateForm } from '../hooks/use-chat-create-form';

/** "Create" choice plus the conversation or channel settings. */
export function ChatCreateFields({ form }: { form: ChatCreateForm }) {
  const { conversation: c, channel: ch } = form;
  return (
    <>
      <Field>
        <FieldLabel>Create</FieldLabel>
        <Select
          value={form.target}
          onValueChange={(value) =>
            form.setTarget(value === 'channel' ? 'channel' : 'conversation')
          }
        >
          <SelectTrigger aria-label="Create">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="conversation">Conversation</SelectItem>
            <SelectItem value="channel">Channel</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      {form.isConversation ? (
        <>
          <Field>
            <FieldLabel>Type</FieldLabel>
            <Select
              value={c.threadType}
              onValueChange={(value) => {
                if (value === 'group') form.chooseGroup();
                else c.setThreadType(asThreadType(value));
              }}
            >
              <SelectTrigger aria-label="Type">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="direct">Direct</SelectItem>
                <SelectItem value="group">Group</SelectItem>
                <SelectItem value="channel">Channel</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel>Title (optional)</FieldLabel>
            <Input
              value={c.threadTitle}
              onChange={(event) => c.setThreadTitle(event.target.value)}
              placeholder="Thread title"
            />
          </Field>
        </>
      ) : (
        <>
          <Field>
            <FieldLabel>Channel Type</FieldLabel>
            <Select
              value={ch.channelType}
              onValueChange={(value) => ch.setChannelType(value === 'voice' ? 'voice' : 'text')}
            >
              <SelectTrigger aria-label="Channel Type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="text">Text</SelectItem>
                <SelectItem value="voice">Voice</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel>Visibility</FieldLabel>
            <Select
              value={ch.channelVisibility}
              onValueChange={(value) =>
                ch.setChannelVisibility(value === 'private' ? 'private' : 'public')
              }
            >
              <SelectTrigger aria-label="Visibility">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="public">Public</SelectItem>
                <SelectItem value="private">Private</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input
              value={ch.channelName}
              onChange={(event) => ch.setChannelName(event.target.value)}
              placeholder="Channel name"
            />
          </Field>
          <Field>
            <FieldLabel>Description (optional)</FieldLabel>
            <Input
              value={ch.channelDescription}
              onChange={(event) => ch.setChannelDescription(event.target.value)}
              placeholder="Description"
            />
          </Field>
        </>
      )}
    </>
  );
}

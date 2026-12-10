import { useId, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useListGroupInviteesQuery } from '../../api/communication-groups.api';

export function GroupInviteePicker({
  threadId,
  selected,
  onChange,
}: {
  threadId?: string;
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const id = useId();
  const [search, setSearch] = useState('');
  const query = useListGroupInviteesQuery(threadId ? { threadId } : {});
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const term = search.trim().toLowerCase();
  const choices = (query.data ?? []).filter((person) =>
    [person.name, person.branchName, person.locationName].some((value) =>
      value?.toLowerCase().includes(term),
    ),
  );

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Find eligible colleagues</Label>
      <Input
        id={id}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Name, branch or location"
      />
      <div className="border-surface-border max-h-64 space-y-1 overflow-y-auto rounded-lg border p-2">
        {query.isLoading ? (
          <p className="text-muted-foreground p-2 text-sm" role="status">
            Loading colleagues…
          </p>
        ) : null}
        {query.isError ? (
          <button
            type="button"
            className="text-destructive p-2 text-sm underline"
            onClick={() => void query.refetch()}
          >
            Could not load colleagues. Retry
          </button>
        ) : null}
        {query.isSuccess && !choices.length ? (
          <p className="text-muted-foreground p-2 text-sm">No eligible colleagues match.</p>
        ) : null}
        {choices.map((person) => (
          <label
            key={person.userId}
            className="hover:bg-muted flex cursor-pointer items-center gap-3 rounded-md p-2"
          >
            <Checkbox
              checked={selectedSet.has(person.userId)}
              disabled={selected.length >= 100 && !selectedSet.has(person.userId)}
              onCheckedChange={(checked) =>
                onChange(
                  checked
                    ? [...selected, person.userId]
                    : selected.filter((personId) => personId !== person.userId),
                )
              }
            />
            <span className="min-w-0 text-sm">
              <span className="block truncate font-medium">{person.name}</span>
              <span className="text-muted-foreground block truncate text-xs">
                {[person.branchName, person.locationName].filter(Boolean).join(' · ')}
              </span>
            </span>
          </label>
        ))}
      </div>
      <p className="text-muted-foreground text-xs">{selected.length} selected</p>
    </div>
  );
}

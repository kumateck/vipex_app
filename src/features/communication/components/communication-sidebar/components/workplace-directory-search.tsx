import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { WORKPLACE_SEARCH_ID } from '../types/communication-sidebar.types';

/** Directory search field; the Find tool in the header focuses it. */
export function WorkplaceDirectorySearch({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative">
      <Search
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
        aria-hidden="true"
      />
      <Input
        id={WORKPLACE_SEARCH_ID}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="pl-8"
      />
    </div>
  );
}

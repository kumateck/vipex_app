import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  SelectContent as SearchableSelectContent,
  SelectItem as SearchableSelectItem,
} from '@/components/ui/select-searchable';

export const ALL = 'all';

/** Lists longer than this get a search box (employees, branches). */
const SEARCH_THRESHOLD = 8;

/** A filter dropdown with an "All …" option, for `FilterBar`. Value `ALL` means no filter. */
export function FilterSelect({
  label,
  allLabel,
  value,
  onChange,
  options,
  className = 'w-44',
}: {
  label: string;
  allLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<{ value: string; label: string }>;
  className?: string;
}) {
  const searchable = options.length > SEARCH_THRESHOLD;
  const Content = searchable ? SearchableSelectContent : SelectContent;
  const Item = searchable ? SearchableSelectItem : SelectItem;
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <Content>
        <Item value={ALL}>{allLabel}</Item>
        {options.map((option) => (
          <Item key={option.value} value={option.value}>
            {option.label}
          </Item>
        ))}
      </Content>
    </Select>
  );
}

/** Options for `FilterSelect` from a status map. */
export function statusOptions(map: Record<number, { label: string }>) {
  return Object.entries(map).map(([value, status]) => ({ value, label: status.label }));
}

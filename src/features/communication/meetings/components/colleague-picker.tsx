import { MultiSelect } from '@/components/ui/multi-select';
import { useListUserOptionsQuery, type UserOption } from '@/features/users/api/users.api';
import { useAuthStore } from '@/stores/auth-store';

type Props = { value: string[]; onChange: (next: string[]) => void; exclude?: string[] };

const label = (option: UserOption) =>
  option.roleName ? `${option.fullname} · ${option.roleName}` : option.fullname;
const valueOf = (option: UserOption) => option.id;

/** Pick colleagues from the company to invite. */
export function ColleaguePicker({ value, onChange, exclude = [] }: Props) {
  const currentUserId = useAuthStore((state) => state.user?.id ?? '');
  const { data: options = [] } = useListUserOptionsQuery();
  const hidden = new Set([currentUserId, ...exclude]);
  return (
    <MultiSelect
      options={options.filter((option) => !hidden.has(option.id))}
      value={value}
      onValueChange={onChange}
      getLabel={label}
      getValue={valueOf}
      placeholder="Choose colleagues"
      searchPlaceholder="Search colleagues"
      emptyMessage="No colleagues found."
    />
  );
}

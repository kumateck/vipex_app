import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  SCREEN_TIMEOUT_OPTIONS_MINUTES,
  formatScreenTimeoutLabel,
} from '@/features/auth/constants';

/** Read-only account facts set by an administrator. */
export function ProfileAccountFields({
  email,
  roleName,
  branchName,
  locationName,
}: {
  email: string;
  roleName: string;
  branchName: string;
  locationName: string;
}) {
  const rows = [
    { id: 'profile-email', label: 'Email', value: email },
    { id: 'profile-role', label: 'Role', value: roleName },
    { id: 'profile-branch', label: 'Branch', value: branchName },
    { id: 'profile-location', label: 'Location', value: locationName },
  ];
  return (
    <FieldGroup className="grid gap-4 md:grid-cols-2">
      {rows.map((row) => (
        <Field key={row.id}>
          <FieldLabel htmlFor={row.id}>{row.label}</FieldLabel>
          <Input id={row.id} value={row.value} readOnly disabled placeholder={row.label} />
        </Field>
      ))}
    </FieldGroup>
  );
}

/** Screen timeout: applies at once on this device, outside the profile form. */
export function ProfileScreenTimeoutField({
  timeoutMinutes,
  onTimeoutChange,
  disabled,
}: {
  timeoutMinutes: number;
  onTimeoutChange: (value: string) => void;
  disabled: boolean;
}) {
  return (
    <Field className="md:max-w-sm">
      <FieldLabel htmlFor="profile-screen-timeout">Screen timeout</FieldLabel>
      <Select value={String(timeoutMinutes)} onValueChange={onTimeoutChange} disabled={disabled}>
        <SelectTrigger id="profile-screen-timeout">
          <SelectValue placeholder="Select timeout" />
        </SelectTrigger>
        <SelectContent>
          {SCREEN_TIMEOUT_OPTIONS_MINUTES.map((minutes) => (
            <SelectItem key={minutes} value={String(minutes)}>
              {formatScreenTimeoutLabel(minutes)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

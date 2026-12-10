import { useId } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const SYSTEM_DEFAULT = '__default__';

type Field = {
  label: string;
  value: string;
  devices: MediaDeviceInfo[];
  disabled?: boolean;
  onChange: (value: string) => void;
};

/** Microphone, speaker and camera choices; selections persist on this device. */
export function CallDevicesDialog({
  open,
  onOpenChange,
  fields,
  onRefresh,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fields: Field[];
  onRefresh: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="flex-row items-start justify-between gap-2 pr-8">
          <div className="space-y-1">
            <DialogTitle>Call devices</DialogTitle>
            <DialogDescription>Changes apply to this call right away.</DialogDescription>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Refresh devices" onClick={onRefresh}>
            <RefreshCw className="size-4" aria-hidden="true" />
          </Button>
        </DialogHeader>
        {fields.map((field) => (
          <DeviceField key={field.label} {...field} />
        ))}
      </DialogContent>
    </Dialog>
  );
}

function DeviceField({ label, value, devices, disabled, onChange }: Field) {
  const id = useId();
  const listed = devices.filter((device) => device.deviceId);
  const selected = listed.some((device) => device.deviceId === value) ? value : SYSTEM_DEFAULT;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Select value={selected} disabled={disabled} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder="System default" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={SYSTEM_DEFAULT}>System default</SelectItem>
          {listed.map((device) => (
            <SelectItem key={device.deviceId} value={device.deviceId}>
              {device.label || `${label} ${device.deviceId.slice(0, 6)}`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {!listed.length ? (
        <p className="text-muted-foreground text-xs">
          No {label.toLowerCase()} found yet. Allow access, then refresh.
        </p>
      ) : null}
    </div>
  );
}

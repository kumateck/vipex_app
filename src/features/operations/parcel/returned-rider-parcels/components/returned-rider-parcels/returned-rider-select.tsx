import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';

type Props = {
  id: string;
  riders: { id: string; fullname: string }[];
  value: string;
  onChange: (riderUserId: string) => void;
};

/** The rider that row and bulk redispatch send parcels to. */
export function ReturnedRiderSelect({ id, riders, value, onChange }: Props) {
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={id}>Rider for redispatch</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="h-control-sm w-60">
          <SelectValue placeholder="Select rider" />
        </SelectTrigger>
        <SelectContent>
          {riders.map((rider) => (
            <SelectItem key={rider.id} value={rider.id}>
              {rider.fullname}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

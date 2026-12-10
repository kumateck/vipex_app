import { Button } from '@/components/ui/button';
import { SelectionActions } from '@/shared/datatable';
import { ReturnedRiderSelect } from './returned-rider-select';

type ReturnedRiderParcelsBulkBarProps = {
  count: number;
  riderUserId: string;
  riders: { id: string; fullname: string }[];
  onRiderChange: (riderUserId: string) => void;
  isBusy: boolean;
  onBulkRedispatch: () => void;
  onClear: () => void;
};

export function ReturnedRiderParcelsBulkBar({
  count,
  riderUserId,
  riders,
  onRiderChange,
  isBusy,
  onBulkRedispatch,
  onClear,
}: ReturnedRiderParcelsBulkBarProps) {
  return (
    <SelectionActions count={count} noun="parcel" busy={isBusy} onClear={onClear}>
      <ReturnedRiderSelect
        id="rider-returns-bulk-rider"
        riders={riders}
        value={riderUserId}
        onChange={onRiderChange}
      />
      <Button size="sm" disabled={!riderUserId || isBusy} onClick={onBulkRedispatch}>
        {isBusy ? 'Redispatching…' : `Redispatch ${count} to rider`}
      </Button>
    </SelectionActions>
  );
}

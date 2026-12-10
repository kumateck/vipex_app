import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export type IncomingTransitFilterValues = {
  sentDate?: string;
  sourceId?: string;
  consignmentNumber?: string;
};

type Props = {
  branches: { id: string; name: string }[];
  /** Filters in use, so the form opens showing them. */
  value: IncomingTransitFilterValues;
  onApply: (filters: IncomingTransitFilterValues) => void;
};

/** Counts the incoming filters in use, for the Filters button. */
export function countIncomingFilters(value: IncomingTransitFilterValues) {
  return [value.sentDate, value.sourceId, value.consignmentNumber].filter(Boolean).length;
}

/** Incoming in-transit filters, shown in the Filters dialog. Applies on Apply Filters. */
export function IncomingTransitFilters({ branches, value, onApply }: Props) {
  const [sentDate, setSentDate] = useState<Date | undefined>(() =>
    value.sentDate ? parseISO(value.sentDate) : undefined,
  );
  const [sourceId, setSourceId] = useState(value.sourceId ?? 'all');
  const [consignmentNumber, setConsignmentNumber] = useState(value.consignmentNumber ?? '');

  return (
    <form
      className="grid gap-3 sm:grid-cols-2 sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        onApply({
          sentDate: sentDate ? format(sentDate, 'yyyy-MM-dd') : undefined,
          sourceId: sourceId === 'all' ? undefined : sourceId,
          consignmentNumber: consignmentNumber.trim() || undefined,
        });
      }}
    >
      <label className="space-y-1 text-sm font-medium">
        <span>Send Date</span>
        <DatePicker date={sentDate} onDateChange={setSentDate} placeholder="Any send date" />
      </label>
      <div className="space-y-1 text-sm font-medium">
        <span>Source Branch</span>
        <Select value={sourceId} onValueChange={setSourceId}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All branches" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All branches</SelectItem>
            {branches.map((branch) => (
              <SelectItem key={branch.id} value={branch.id}>
                {branch.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <label className="space-y-1 text-sm font-medium">
        <span>Consignment Number</span>
        <Input
          value={consignmentNumber}
          onChange={(event) => setConsignmentNumber(event.target.value)}
          placeholder="Number or code"
        />
      </label>
      <div className="flex flex-wrap gap-2 sm:col-span-2 sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setSentDate(undefined);
            setSourceId('all');
            setConsignmentNumber('');
            onApply({});
          }}
        >
          Clear Filters
        </Button>
        <Button type="submit">Apply Filters</Button>
      </div>
    </form>
  );
}

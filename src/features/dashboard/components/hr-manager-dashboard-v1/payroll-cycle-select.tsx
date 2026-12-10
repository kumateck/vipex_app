import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { ALL_CYCLES } from '../../hooks/use-payroll-cycle-choice';

/** Payroll cycle used by the payroll figures on the HR manager dashboard. */
export function PayrollCycleSelect({
  cycles,
  value,
  onChange,
  disabled,
}: {
  cycles: readonly { id: string; name: string }[];
  value: string | null;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-2 md:max-w-sm">
      <div className="text-sm font-medium">Payroll Cycle</div>
      <Select value={value ?? ALL_CYCLES} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger aria-label="Payroll cycle">
          <SelectValue placeholder="Select payroll cycle" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_CYCLES}>Select payroll cycle</SelectItem>
          {cycles.map((cycle) => (
            <SelectItem key={cycle.id} value={cycle.id}>
              {cycle.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

import type { DateRange } from 'react-day-picker';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import type { CustomerPaymentRole, CustomerPerformanceBranch } from '@/shared/reporting';
import { customerPerformanceRoleLabels } from '../../utils';
import { CustomerPaymentBranchFilter } from './customer-payment-branch-filter';

type Props = {
  dates: DateRange | undefined;
  onDatesChange: (dates: DateRange | undefined) => void;
  branchName: string;
  branchId: string;
  onBranchChange: (branchId: string) => void;
  branches?: CustomerPerformanceBranch[];
  role: CustomerPaymentRole;
  onRoleChange: (role: CustomerPaymentRole) => void;
};

export function CustomerPerformanceFilters(props: Props) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="space-y-2" role="group" aria-labelledby="customer-payment-dates">
        <Label id="customer-payment-dates">Payment dates</Label>
        <DateRangePicker value={props.dates} onChange={props.onDatesChange} />
        <p className="text-xs text-muted-foreground">Ghana dates inclusive. Up to 366 days.</p>
      </div>
      <CustomerPaymentBranchFilter
        branchName={props.branchName}
        branchId={props.branchId}
        branches={props.branches}
        onBranchChange={props.onBranchChange}
      />
      <div className="space-y-2">
        <Label htmlFor="customer-payment-role">Payment role</Label>
        <Select
          value={props.role}
          onValueChange={(role) => props.onRoleChange(role as CustomerPaymentRole)}
        >
          <SelectTrigger id="customer-payment-role">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(customerPerformanceRoleLabels).map(([role, label]) => (
              <SelectItem key={role} value={role}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

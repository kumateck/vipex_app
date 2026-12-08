import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import type { CustomerPerformanceBranch } from '@/shared/reporting';

export function CustomerPaymentBranchFilter({
  branchName,
  branchId,
  branches,
  onBranchChange,
}: {
  branchName: string;
  branchId: string;
  branches?: CustomerPerformanceBranch[];
  onBranchChange: (branchId: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={branches ? 'customer-payment-branch' : undefined}>Payment branch</Label>
      {branches ? (
        <Select value={branchId} onValueChange={onBranchChange}>
          <SelectTrigger id="customer-payment-branch">
            <SelectValue />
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
      ) : (
        <div className="rounded-md border px-3 py-2 text-sm">{branchName}</div>
      )}
    </div>
  );
}

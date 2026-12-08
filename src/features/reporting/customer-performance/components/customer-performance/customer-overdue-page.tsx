import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import type { CustomerOverdueBand } from '@/shared/reporting';
import { useCustomerOverdue } from '../../hooks';
import { customerOverdueTitle, overdueBandLabels } from '../../utils';
import { CustomerStatusReportPage } from './customer-status-report-page';

export function CustomerOverduePage() {
  const report = useCustomerOverdue();
  return (
    <CustomerStatusReportPage
      title={customerOverdueTitle}
      description="Company-wide customer credit balances past their due date."
      document={report.document}
      isFetching={report.isFetching}
      isError={report.isError}
      load={report.load}
      filters={
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="customer-overdue-band">Days overdue</Label>
            <Select
              value={report.band}
              onValueChange={(band) => report.setBand(band as CustomerOverdueBand)}
            >
              <SelectTrigger id="customer-overdue-band">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(overdueBandLabels).map(([band, label]) => (
                  <SelectItem key={band} value={band}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="customer-overdue-search">Customer name or telephone</Label>
            <Input
              id="customer-overdue-search"
              value={report.customerSearch}
              maxLength={100}
              onChange={(event) => report.setCustomerSearch(event.target.value)}
            />
          </div>
        </div>
      }
    />
  );
}

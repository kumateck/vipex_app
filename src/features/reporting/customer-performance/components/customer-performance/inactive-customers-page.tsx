import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import type { InactiveCustomerDays } from '@/shared/reporting';
import { useInactiveCustomers } from '../../hooks';
import { inactiveCustomersTitle } from '../../utils';
import { CustomerPaymentBranchFilter } from './customer-payment-branch-filter';
import { CustomerStatusReportPage } from './customer-status-report-page';

export function InactiveCustomersPage() {
  const report = useInactiveCustomers();
  return (
    <CustomerStatusReportPage
      title={inactiveCustomersTitle}
      description="Previously paying customers outside the selected payment activity window."
      document={report.document}
      isFetching={report.isFetching}
      isError={report.isError}
      load={report.load}
      filters={
        <div className="grid gap-4 sm:grid-cols-2">
          <CustomerPaymentBranchFilter
            branchName={report.branchName}
            branchId={report.branchId}
            branches={report.isHeadOffice ? (report.branches.data ?? []) : undefined}
            onBranchChange={report.setBranchId}
          />
          <div className="space-y-2">
            <Label htmlFor="inactive-customer-days">Inactivity window</Label>
            <Select
              value={report.days}
              onValueChange={(days) => report.setDays(days as InactiveCustomerDays)}
            >
              <SelectTrigger id="inactive-customer-days">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['30', '60', '90', '180'].map((days) => (
                  <SelectItem key={days} value={days}>
                    {days} days
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {report.branches.isError ? (
            <p role="alert" className="text-sm text-destructive sm:col-span-2">
              The branch list could not be loaded. You can still run the report for all branches.
            </p>
          ) : null}
        </div>
      }
    />
  );
}

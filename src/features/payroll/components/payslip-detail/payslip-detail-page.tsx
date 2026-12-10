import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DetailPage, StatusBadge, type SummaryItem } from '@/shared/layout';
import { usePayslipDetail } from '../../hooks/use-payslip-detail';
import { formatMoneyPsw } from '../payroll-inputs/payroll-input-utils';
import { PayslipItemsTable } from './payslip-items-table';

const BACK = { to: '/payroll/cycles', label: 'Payroll' };
const day = (value?: string | null) => value?.slice(0, 10) ?? '-';

/** Payslip (ERP detail template): pay summary, employee and period, earnings and deductions. */
export function PayslipDetailPage() {
  const { data, query, earnings, deductions, print, notFound } = usePayslipDetail();

  if (notFound || !data) {
    return (
      <DetailPage
        title="Payslip"
        back={BACK}
        loading={!notFound && query.isLoading}
        error={notFound ? new Error('Payslip not found.') : query.error}
        onRetry={notFound ? undefined : query.refetch}
      />
    );
  }

  const money = (amount: number) => formatMoneyPsw(amount, data.currencyCode);
  const summary: SummaryItem[] = [
    { label: 'Net pay', value: money(data.netPayPsw), tone: 'success' },
    { label: 'Gross pay', value: money(data.grossPayPsw) },
    { label: 'Total deductions', value: money(data.totalDeductionsPsw) },
    { label: 'Base pay', value: money(data.basePayPsw) },
  ];

  return (
    <DetailPage
      title={`Payslip ${data.payslipNumber}`}
      description={`${data.employeeName} • ${data.payrollCycleName}`}
      back={BACK}
      status={
        <StatusBadge tone={data.issuedAt ? 'success' : 'neutral'}>
          {data.issuedAt ? 'Issued' : 'Not issued'}
        </StatusBadge>
      }
      actions={
        <Button onClick={() => void print()}>
          <Printer aria-hidden="true" />
          Print payslip
        </Button>
      }
      summary={summary}
    >
      <dl className="border-surface-border bg-card grid gap-layout rounded-lg border p-card text-sm md:grid-cols-2">
        <div className="space-y-1">
          <dt className="text-muted-foreground text-xs">Employee</dt>
          <dd>
            {data.employeeName} ({data.employeeNumber})
          </dd>
          <dd className="text-muted-foreground">
            {data.departmentName ?? '-'} • {data.jobTitleName ?? '-'}
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="text-muted-foreground text-xs">Payroll period</dt>
          <dd>
            {data.payrollCycleName}: {day(data.periodStart)} to {day(data.periodEnd)}
          </dd>
          <dd className="text-muted-foreground">
            Payment date {day(data.paymentDate)} • Issued {day(data.issuedAt)}
          </dd>
        </div>
      </dl>
      <PayslipItemsTable
        label="Earnings"
        items={earnings}
        currencyCode={data.currencyCode}
        emptyTitle="No earnings found on this payslip"
      />
      <PayslipItemsTable
        label="Deductions"
        items={deductions}
        currencyCode={data.currencyCode}
        emptyTitle="No deductions found on this payslip"
      />
    </DetailPage>
  );
}

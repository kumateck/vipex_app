import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { PageError, ReportPage, SummaryStrip } from '@/shared/layout';
import { useMyDailySales } from '../../hooks';
import { SalesPrint } from './sales-print';
import { Transactions } from './transactions';

export function MyDailySales() {
  const sales = useMyDailySales();
  const { user, report, display } = sales;
  if (!sales.allowed || !user) {
    return (
      <PageError title="Cashier access required" error="You cannot view daily cashier sales." />
    );
  }
  return (
    <ReportPage
      title="My Daily Sales"
      description={`${user.fullname} · ${user.branch?.name ?? 'Current branch'} · Voided payments are excluded from totals.`}
      actions={
        <Button
          variant="outline"
          disabled={sales.isFetching || !display?.rows.length}
          onClick={() => void sales.print()}
        >
          Print report
        </Button>
      }
      filters={
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium">Transaction date (GMT)</span>
          <DatePicker className="w-auto" date={sales.date} onDateChange={sales.selectDate} />
          <Button onClick={sales.refresh} disabled={sales.isFetching}>
            {sales.isFetching ? 'Loading…' : 'Refresh'}
          </Button>
        </div>
      }
      hasRun
      fill
      error={sales.error}
      onRetry={sales.refresh}
      summary={display?.summary}
    >
      {display ? <SummaryStrip items={display.methods} /> : null}
      <Transactions key={report?.date} rows={display?.rows} fetching={sales.isFetching} />
      {display && report ? (
        <SalesPrint
          printRef={sales.printRef}
          company={user.company?.name ?? 'Company'}
          branch={user.branch?.name ?? 'Current branch'}
          cashier={user.fullname}
          date={report.date}
          generatedAt={report.generatedAt}
          display={display}
        />
      ) : null}
    </ReportPage>
  );
}

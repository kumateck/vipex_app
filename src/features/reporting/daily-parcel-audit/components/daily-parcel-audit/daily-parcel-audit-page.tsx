import { lazy, Suspense, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ReportPage } from '@/shared/layout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDailyParcelAudit } from '../../hooks/use-daily-parcel-audit';
import { DailyParcelAuditSummaryDialog } from '../../dialogs/daily-parcel-audit-summary-dialog';
import { formatMoneyPsw } from '../../utils/daily-parcel-audit.utils';
import { DailyParcelAuditFilters } from './daily-parcel-audit-filters';
import { DailyParcelAuditPrint } from './daily-parcel-audit-print';
import { DailyParcelAuditTable } from './daily-parcel-audit-table';

const DailyParcelAuditAnalytics = lazy(() =>
  import('./daily-parcel-audit-analytics').then((module) => ({
    default: module.DailyParcelAuditAnalytics,
  })),
);

export function DailyParcelAuditPage() {
  const audit = useDailyParcelAudit();
  const [summaryOpen, setSummaryOpen] = useState(false);
  const title = audit.view === 'receiver' ? 'Receiver to Pay' : 'Sender-paid';
  return (
    <ReportPage
      title="Daily Parcel Audit"
      description="Parcels created on the selected day. Payment and delivery reflect current records."
      actions={
        <>
          <Button onClick={audit.load} disabled={!audit.canLoad || audit.isFetching}>
            {audit.isFetching ? 'Loading…' : 'Load report'}
          </Button>
          <Button variant="outline" disabled={!audit.report} onClick={() => setSummaryOpen(true)}>
            View summary
          </Button>
          <Button variant="outline" disabled={!audit.report} onClick={audit.downloadCsv}>
            Export CSV
          </Button>
          <Button variant="outline" disabled={!audit.report} onClick={() => void audit.print()}>
            Print
          </Button>
        </>
      }
      filters={
        <div className="space-y-3">
          <p className="text-muted-foreground text-sm">
            Branch users are limited to their own branch; head office may select any branch.
          </p>
          <DailyParcelAuditFilters
            date={audit.date}
            onDateChange={audit.setDate}
            branchId={audit.selectedBranchId}
            onBranchChange={audit.setSelectedBranchId}
            isHeadOffice={audit.isHeadOffice}
            branchName={audit.user?.branch?.name ?? 'My branch'}
            branches={audit.branches}
            view={audit.view}
            onViewChange={audit.setView}
            paymentStatus={audit.paymentStatus}
            onPaymentStatusChange={audit.setPaymentStatus}
            deliveryStatus={audit.deliveryStatus}
            onDeliveryStatusChange={audit.setDeliveryStatus}
          />
        </div>
      }
      hasRun={Boolean(audit.report)}
      error={audit.isError ? 'Could not load the audit report. Please try again.' : undefined}
      onRetry={audit.load}
      summary={[
        { label: 'Parcels', value: String(audit.totals.parcels) },
        { label: 'Delivered', value: String(audit.totals.delivered) },
        { label: 'Receiver collected', value: formatMoneyPsw(audit.totals.receiverPaidPsw) },
        {
          label: 'Receiver outstanding',
          value: formatMoneyPsw(audit.totals.receiverOutstandingPsw),
        },
      ]}
    >
      <p className="text-sm font-medium">
        {title} · {audit.report?.filters.date} · {audit.branchName} · {audit.rows.length} parcels in
        view
      </p>
      <Tabs defaultValue="details">
        <TabsList aria-label="Report display">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>
        <TabsContent value="details">
          <DailyParcelAuditTable rows={audit.rows} view={audit.view} />
        </TabsContent>
        <TabsContent value="analytics">
          <Suspense fallback={<p className="text-muted-foreground text-sm">Loading charts…</p>}>
            <DailyParcelAuditAnalytics rows={audit.rows} view={audit.view} />
          </Suspense>
        </TabsContent>
      </Tabs>
      <DailyParcelAuditSummaryDialog
        open={summaryOpen}
        onOpenChange={setSummaryOpen}
        totals={audit.totals}
        title={`${title} · ${audit.report?.filters.date ?? audit.date}`}
      />
      {audit.report ? (
        <DailyParcelAuditPrint
          printRef={audit.printRef}
          companyName={audit.user?.company?.name ?? 'Company'}
          generatedAt={audit.report.generatedAt}
          date={audit.report.filters.date}
          branchName={audit.branchName}
          view={audit.view}
          rows={audit.rows}
        />
      ) : null}
    </ReportPage>
  );
}

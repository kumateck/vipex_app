import { memo, type RefObject } from 'react';
import { PrintableReportDocument } from '@/features/reporting/components/printable-report-document';
import type { salesDisplay } from '../../utils';

type Props = {
  printRef: RefObject<HTMLDivElement | null>;
  company: string;
  branch: string;
  cashier: string;
  date: string;
  generatedAt: string;
  display: ReturnType<typeof salesDisplay>;
};

export const SalesPrint = memo(function SalesPrint({
  printRef,
  company,
  branch,
  cashier,
  date,
  generatedAt,
  display,
}: Props) {
  return (
    <div className="hidden">
      <PrintableReportDocument
        ref={printRef}
        companyName={company}
        paperSize="A4"
        title="My Daily Sales"
        subtitle="Voided payments are excluded from sales totals."
        generatedAt={generatedAt}
        filters={[
          { label: 'Cashier', value: cashier },
          { label: 'Branch', value: branch },
          { label: 'Transaction date (GMT)', value: date },
        ]}
        summary={[...display.summary, ...display.methods]}
        sections={[
          {
            heading: 'Transactions',
            headers: [
              'Time',
              'Booking / Tracking',
              'Receipt / ID',
              'Route',
              'Charge / Module',
              'Paid by',
              'Method',
              'Status',
              'Amount',
            ],
            rows: display.rows.map((row) => [
              row.time,
              [row.bookingCode, row.trackingCode].join(' / '),
              row.reference,
              row.route,
              [row.charge, row.module].join(' / '),
              row.paidBy,
              row.methodLabel,
              row.status,
              row.amount,
            ]),
          },
        ]}
      />
    </div>
  );
});

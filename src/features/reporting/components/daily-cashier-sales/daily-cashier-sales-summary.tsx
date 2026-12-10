import type { DailyCashierSalesReport } from '@/features/reporting/api/reporting.api';
import { SummaryStrip } from '@/shared/layout';
import { formatMoneyPsw } from './daily-cashier-sales-utils';
import { useDeliveryCashierCollections } from './use-delivery-cashier-collections';

type DailyCashierSalesSummaryProps = {
  report?: DailyCashierSalesReport;
};

/** Key figures: sales totals, delivery cashier collections (when present) and payment mix. */
export function DailyCashierSalesSummary({ report }: DailyCashierSalesSummaryProps) {
  const collections = useDeliveryCashierCollections(report);
  return (
    <div className="space-y-3">
      <SummaryStrip
        items={[
          { label: 'Sessions', value: report?.totals.sessions ?? 0 },
          {
            label: 'Outstanding To Be Paid',
            value: formatMoneyPsw(report?.totals.toBePaidPsw ?? 0),
          },
          { label: 'Gross Sales', value: formatMoneyPsw(report?.totals.grossPsw ?? 0) },
          {
            label: 'Sender Sales',
            value: formatMoneyPsw(report?.cashierTypeTotals.senderPsw ?? 0),
          },
          {
            label: 'Receiver Sales',
            value: formatMoneyPsw(report?.cashierTypeTotals.receiverPsw ?? 0),
          },
        ]}
      />
      {collections.visible ? (
        <section className="space-y-2" aria-label="Delivery cashier collections">
          <h2 className="text-sm font-semibold">Delivery cashier collections</h2>
          <SummaryStrip
            items={[
              {
                label: 'Delivery fees received',
                value: formatMoneyPsw(collections.deliveryFeeReceivedPsw),
              },
              {
                label: 'To Be Paid received',
                value: formatMoneyPsw(collections.toBePaidReceivedPsw),
              },
            ]}
          />
        </section>
      ) : null}
      <SummaryStrip
        items={[
          { label: 'Cash', value: formatMoneyPsw(report?.paymentModeTotals.cashPsw ?? 0) },
          { label: 'MTN', value: formatMoneyPsw(report?.paymentModeTotals.mtnPsw ?? 0) },
          { label: 'Telecel', value: formatMoneyPsw(report?.paymentModeTotals.telecelPsw ?? 0) },
          { label: 'AirtelTigo', value: formatMoneyPsw(report?.paymentModeTotals.airtelPsw ?? 0) },
          { label: 'Credit', value: formatMoneyPsw(report?.paymentModeTotals.creditPsw ?? 0) },
        ]}
      />
    </div>
  );
}

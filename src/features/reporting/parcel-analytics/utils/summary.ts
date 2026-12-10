import type { SummaryItem } from '@/shared/layout';
import type { ParcelAnalyticsReport } from '../types';
import { formatCount, formatMoney, formatPercent } from './format';

/** Key figures shown in the report's summary strip. */
export function parcelAnalyticsSummary(report: ParcelAnalyticsReport): SummaryItem[] {
  const t = report.totals;
  return [
    { label: 'Parcels booked', value: formatCount(t.parcels) },
    { label: 'Delivered / collected', value: formatCount(t.delivered) },
    { label: 'Completion rate', value: formatPercent(t.completionRate) },
    { label: 'In transit', value: formatCount(t.inTransit) },
    { label: 'Awaiting collection', value: formatCount(t.awaitingPickup) },
    { label: 'Uncollected 7+ days', value: formatCount(t.uncollected7Days) },
    { label: 'Returned', value: formatCount(t.returned) },
    { label: 'Parcel charges', value: formatMoney(t.chargePsw) },
    { label: 'Receiver outstanding', value: formatMoney(t.receiverOutstandingPsw) },
    {
      label: 'Volume vs previous period',
      value:
        report.volumeGrowthPct === null
          ? 'No baseline'
          : `${report.volumeGrowthPct > 0 ? '+' : ''}${formatPercent(report.volumeGrowthPct)}`,
    },
  ];
}

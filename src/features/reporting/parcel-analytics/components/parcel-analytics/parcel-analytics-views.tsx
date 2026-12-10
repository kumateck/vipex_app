import { lazy, Suspense } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { useParcelAnalytics } from '../../hooks';
import type { ParcelAnalyticsReport } from '../../types';
import { ParcelAnalyticsBranches } from './parcel-analytics-branches';
import { ParcelAnalyticsStatusTable } from './parcel-analytics-status-table';

const ParcelAnalyticsCharts = lazy(() =>
  import('../parcel-analytics-charts').then((module) => ({
    default: module.ParcelAnalyticsCharts,
  })),
);

/** Status breakdown, branch comparison and trend charts of a loaded report. */
export function ParcelAnalyticsViews({
  report,
  setDrilldown,
}: {
  report: ParcelAnalyticsReport;
  setDrilldown: ReturnType<typeof useParcelAnalytics>['setDrilldown'];
}) {
  return (
    <Tabs defaultValue="status">
      <TabsList className="h-auto flex-wrap" aria-label="Parcel analytics views">
        <TabsTrigger value="status">Status breakdown</TabsTrigger>
        <TabsTrigger value="branches">Branch comparison</TabsTrigger>
        <TabsTrigger value="trends">Trends &amp; aging</TabsTrigger>
      </TabsList>
      <TabsContent value="status" className="space-y-3">
        <p className="text-muted-foreground text-sm">
          Select a count to inspect parcels. Average booking age is measured from creation, across
          all statuses.
        </p>
        <ParcelAnalyticsStatusTable
          rows={report.statuses}
          onSelect={(status) => setDrilldown({ status })}
        />
      </TabsContent>
      <TabsContent value="branches" className="space-y-3">
        <p className="text-muted-foreground text-sm">
          Each parcel belongs to one {report.filters.basis === 'source' ? 'booking' : 'destination'}{' '}
          branch. Scroll across for every status; select a count to inspect parcels.
        </p>
        <ParcelAnalyticsBranches
          report={report}
          onSelect={(branchId, status) =>
            setDrilldown({ branchId, ...(status === undefined ? {} : { status }) })
          }
        />
      </TabsContent>
      <TabsContent value="trends">
        <Suspense fallback={<p role="status">Loading charts…</p>}>
          <ParcelAnalyticsCharts report={report} />
        </Suspense>
      </TabsContent>
    </Tabs>
  );
}

import './parcel-analytics.css';
import { Button } from '@/components/ui/button';
import { PageHeader, PageShell, ReportPage } from '@/shared/layout';
import { ParcelAnalyticsFiltersDialog } from '../../dialogs';
import { useParcelAnalytics } from '../../hooks';
import { parcelAnalyticsSummary } from '../../utils';
import { ParcelAnalyticsDetails } from './parcel-analytics-details';
import { ParcelAnalyticsViews } from './parcel-analytics-views';

const TITLE = 'Parcel Analytics';
const DESCRIPTION = 'Explore parcel volumes, branch performance, and current statuses.';

export function ParcelAnalyticsPage() {
  const a = useParcelAnalytics();
  if (!a.allowed) {
    return (
      <PageShell>
        <PageHeader
          title={TITLE}
          description="You do not have permission to view parcel analytics."
        />
      </PageShell>
    );
  }
  const data = a.isFetching || a.isError ? undefined : a.data;

  return (
    <ReportPage
      title={TITLE}
      description={DESCRIPTION}
      actions={
        <>
          <Button variant="outline" onClick={a.exportCsv} disabled={!data}>
            Export CSV
          </Button>
          <Button variant="outline" onClick={() => window.print()} disabled={!data}>
            Print
          </Button>
        </>
      }
      filters={
        <div className="flex flex-wrap items-center gap-3">
          <ParcelAnalyticsFiltersDialog analytics={a} />
          <p className="text-muted-foreground text-sm">
            {a.applied
              ? `${a.scopeName} · ${a.applied.basis === 'source' ? 'Outgoing' : 'Incoming'} · Booked ${a.applied.from} to ${a.applied.to}`
              : 'Open Filters, select a booking period, and apply to load parcel analytics.'}
          </p>
        </div>
      }
      hasRun={Boolean(a.applied)}
      error={a.isError ? a.error : undefined}
      onRetry={a.retry}
      summary={data ? parcelAnalyticsSummary(data) : undefined}
    >
      <div className="parcel-analytics-content space-y-4">
        {a.isFetching ? (
          <p role="status" className="text-muted-foreground text-sm">
            Loading parcel analytics…
          </p>
        ) : null}
        {data ? (
          <>
            <p className="text-muted-foreground text-sm">
              Current records as of {data.generatedAt.replace('T', ' ').slice(0, 19)} UTC. Charges
              are booking values; receiver balances exclude principal moved to customer credit.
            </p>
            {!data.totals.parcels ? (
              <p className="rounded-md border border-dashed p-6 text-sm">
                No parcels match these filters. Try another booking period, branch, or status.
              </p>
            ) : (
              <>
                <ParcelAnalyticsViews report={data} setDrilldown={a.setDrilldown} />
                {a.detailsQuery ? (
                  <div ref={a.detailsRef}>
                    <ParcelAnalyticsDetails
                      key={JSON.stringify(a.detailsQuery)}
                      query={a.detailsQuery}
                      onClose={() => a.setDrilldown(null)}
                    />
                  </div>
                ) : null}
              </>
            )}
          </>
        ) : null}
      </div>
    </ReportPage>
  );
}

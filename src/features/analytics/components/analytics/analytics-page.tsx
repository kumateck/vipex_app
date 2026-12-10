import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { PageError, PageHeader, PageShell } from '@/shared/layout';
import { useAnalyticsPage } from '../../hooks/use-analytics-page';
import {
  BranchAnalyticsModule,
  DefaultAnalyticsModule,
  ExecutiveAnalyticsModule,
  FinancialAnalyticsModule,
  OperationalAnalyticsModule,
  PersonalAnalyticsModule,
} from '../../modules';
import { AnalyticsFilters } from '../analytics-filters';

const loadingSkeleton = (
  <div aria-busy="true" className="space-y-3">
    <Skeleton className="h-24 w-full" />
    <Skeleton className="h-24 w-full" />
    <Skeleton className="h-64 w-full" />
  </div>
);

/** Analytics dashboard: scope parameters, scope badges, then the modules the user may see. */
export function AnalyticsPage() {
  const page = useAnalyticsPage();
  const { modules, data, scope } = page;

  return (
    <PageShell>
      <PageHeader
        title="Analytics Dashboard"
        description="Parcel, cash and profit figures for your scope, from the live reports."
      />
      <div className="border-surface-border bg-card rounded-lg border p-card">
        <AnalyticsFilters onApply={page.applyScope} />
      </div>
      <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
        <Badge variant="secondary">Branch: {page.branchLabel}</Badge>
        <Badge variant="secondary">Location: {page.locationLabel}</Badge>
        <Badge variant="secondary">Range: {page.rangeLabel}</Badge>
        <Badge variant="outline">Scope: {scope.meta.mode}</Badge>
      </div>
      <p className="text-muted-foreground text-xs">
        Parcel figures follow the branch; the location filter applies to cash figures.
      </p>
      {data.error ? (
        <PageError
          title="Some figures could not be loaded"
          error={data.error}
          onRetry={data.retry}
        />
      ) : null}
      {data.loading ? (
        loadingSkeleton
      ) : (
        <div className="space-y-6">
          {modules.basic ? <DefaultAnalyticsModule source={data.parcels} /> : null}
          {modules.operational ? <OperationalAnalyticsModule source={data.parcels} /> : null}
          {modules.financial ? <FinancialAnalyticsModule source={data.cash} /> : null}
          {modules.branch ? <BranchAnalyticsModule source={data.parcels} /> : null}
          {modules.global ? (
            <ExecutiveAnalyticsModule
              profit={data.profit}
              parcels={data.parcels}
              cash={data.cash}
            />
          ) : null}
          {modules.personal ? <PersonalAnalyticsModule source={data.personal} /> : null}
          {!page.hasAnyModule ? (
            <div className="text-muted-foreground rounded-md border border-dashed p-6 text-sm">
              No analytics modules available for your account permissions.
            </div>
          ) : null}
        </div>
      )}
    </PageShell>
  );
}

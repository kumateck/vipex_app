import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { PageError, ReportPage } from '@/shared/layout';
import type { DashboardScopeState } from '../hooks/use-dashboard-scope';
import type { DashboardMetric } from '../types/dashboard.types';
import type { DashboardRoleKey } from '../utils/role-dashboard';
import { DashboardExportActions } from './dashboard-export-actions';
import { DashboardScopeFilterBar } from './dashboard-scope-filter-bar';
import { RoleDashboardGuard } from './role-dashboard-guard';

export interface RoleDashboardLayoutProps {
  role: DashboardRoleKey;
  title: string;
  description: string;
  /** CSV file name prefix, for example `auditor-dashboard`. */
  exportPrefix: string;
  scope: DashboardScopeState;
  /** Key figures: the summary strip and the CSV export. */
  metrics: readonly DashboardMetric[];
  loading: boolean;
  error?: unknown;
  onRetry?: () => void;
  /** Extra parameters shown under the scope bar (for example a payroll cycle). */
  extraFilters?: ReactNode;
  /** Extra badges after the scope badges. */
  extraBadges?: ReactNode;
  /** Charts and detail cards. */
  children: ReactNode;
}

/**
 * Role dashboard on the report template: title with Export CSV and Print, the scope bar as the
 * parameters, a prompt until a scope is applied, then key figures, charts and detail cards.
 * A failed report shows a Retry banner above the figures; the reports that loaded stay visible.
 */
export function RoleDashboardLayout({
  role,
  title,
  description,
  exportPrefix,
  scope,
  metrics,
  loading,
  error,
  onRetry,
  extraFilters,
  extraBadges,
  children,
}: RoleDashboardLayoutProps) {
  const hasScope = Boolean(scope.scope);
  return (
    <RoleDashboardGuard role={role}>
      <ReportPage
        title={title}
        description={description}
        actions={
          <DashboardExportActions
            filenamePrefix={exportPrefix}
            disabled={!hasScope}
            rows={metrics.map((metric) => ({ metric: metric.label, value: metric.value }))}
          />
        }
        filters={
          <div className="space-y-3">
            <DashboardScopeFilterBar onApply={scope.setScope} />
            {extraFilters}
          </div>
        }
        hasRun={hasScope}
        summary={metrics.map((metric) => ({
          label: metric.label,
          value: loading ? '…' : metric.value,
        }))}
      >
        {error ? (
          <PageError title="Some figures could not be loaded" error={error} onRetry={onRetry} />
        ) : null}
        <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="secondary">Branch: {scope.branchId ?? 'All'}</Badge>
          <Badge variant="secondary">Location: {scope.locationId ?? 'All'}</Badge>
          <Badge variant="secondary">
            Date: {scope.from}
            {scope.to !== scope.from ? ` to ${scope.to}` : ''}
          </Badge>
          {extraBadges}
          {loading ? <Badge>Loading...</Badge> : null}
        </div>
        {children}
      </ReportPage>
    </RoleDashboardGuard>
  );
}

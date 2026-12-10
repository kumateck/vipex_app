import { PageHeader, PageShell } from '@/shared/layout';
import { useReportsCenter } from '../../hooks/use-reports-center';
import type { ReportKey } from '../../types/reports-center.types';
import { ActiveReport } from './active-report';

export interface ReportsPageProps {
  initialReport?: ReportKey;
  /** One report on its own route (no picker); otherwise the `/reports` hub. */
  standalone?: boolean;
}

/** Reports Center hub and the single-report routes built on it. */
export function ReportsPage({ initialReport = 'employees', standalone = false }: ReportsPageProps) {
  const state = useReportsCenter(initialReport, standalone);

  if (!state.availableReports.length) {
    return (
      <PageShell>
        <PageHeader
          title="Reports"
          description="Your current role does not include access to any report set in this area."
        />
      </PageShell>
    );
  }

  return <ActiveReport key={state.filters.activeReport} state={state} standalone={standalone} />;
}

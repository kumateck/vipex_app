import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  useGetInventoryMonitoringSummaryQuery,
  useRunInventoryDailyAutomationMutation,
} from '@/features/inventory/api';
import { DetailPage } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';

export function InventoryMonitoringPage() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const { data, isLoading, error, refetch } = useGetInventoryMonitoringSummaryQuery(
    { companyId: companyId ?? '', daysAhead: 30, issueLookbackDays: 90 },
    { skip: !companyId },
  );
  const [runDaily, { isLoading: running }] = useRunInventoryDailyAutomationMutation();

  const onRunDaily = async () => {
    if (!companyId) return;
    try {
      await runDaily({ companyId, daysAhead: 30, sendEmailAlerts: true }).unwrap();
      toast.success('Inventory daily automation executed');
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to run automation');
    }
  };

  const summary = data
    ? [
        { label: 'Open reservation exceptions', value: data.reservationExceptions.openCount },
        { label: 'Short reservations', value: data.reservationExceptions.shortCount },
        { label: 'Near expiry lots', value: data.lotRisk.nearExpiryCount },
        { label: 'Expired lots', value: data.lotRisk.expiredCount },
        { label: 'At-risk qty', value: data.lotRisk.atRiskQuantity },
        { label: 'FEFO compliance', value: `${data.lotRisk.fefoComplianceRatePct}%` },
        { label: 'Draft counts', value: data.stockCountSessions.draft },
        { label: 'Submitted counts', value: data.stockCountSessions.submitted },
      ]
    : undefined;

  return (
    <DetailPage
      title="Inventory Monitoring"
      description="Reservation exceptions, lot risk and count sessions for the next 30 days."
      back={{ to: '/inventory', label: 'Back to inventory dashboard' }}
      actions={
        <>
          <Button asChild variant="outline">
            <Link to="/inventory/stock-lots/analytics">Lot Analytics</Link>
          </Button>
          <Button onClick={onRunDaily} disabled={running || !companyId}>
            Run Daily Job
          </Button>
        </>
      }
      loading={isLoading}
      error={error}
      onRetry={() => void refetch()}
      summary={summary}
    >
      {!isLoading && !error && !data ? (
        <p className="text-sm text-muted-foreground">No monitoring data.</p>
      ) : null}
    </DetailPage>
  );
}

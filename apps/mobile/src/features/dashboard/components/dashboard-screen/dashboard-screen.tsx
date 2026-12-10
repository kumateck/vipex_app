import { canViewDashboard, resolveMobileDashboardKind } from '@mobile/lib/permissions';
import { EmptyState, Screen } from '@mobile/components/ui/v2';
import { useAuth } from '@mobile/providers/auth-provider';
import { CashierDashboard } from '../cashier-dashboard';
import { RiderDashboard } from '../rider-dashboard';
import { StandardDashboard } from '../standard-dashboard';

export function DashboardScreen() {
  const { session } = useAuth();
  const user = session.user;
  const dashboardKind = resolveMobileDashboardKind(user?.userType);

  if (!canViewDashboard(user?.permissions)) {
    return (
      <Screen scrollable={false}>
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="You do not have permission to view the dashboard."
        />
      </Screen>
    );
  }

  if (dashboardKind === 'cashier') return <CashierDashboard />;
  if (dashboardKind === 'rider') return <RiderDashboard />;
  return <StandardDashboard />;
}

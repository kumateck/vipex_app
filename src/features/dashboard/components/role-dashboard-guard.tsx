import type { ReactNode } from 'react';
import { PageHeader, PageShell } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import type { DashboardRoleKey } from '../utils/role-dashboard';
import { DASHBOARD_ROLE_LABELS, resolveDashboardRoleKey } from '../utils/role-dashboard';

export function RoleDashboardGuard({
  role,
  children,
}: {
  role: DashboardRoleKey;
  children: ReactNode;
}) {
  const user = useAuthStore((state) => state.user);
  const actualRoleKey = resolveDashboardRoleKey(user?.role?.name);

  if (actualRoleKey !== role) {
    return (
      <PageShell>
        <PageHeader
          title={DASHBOARD_ROLE_LABELS[role]}
          description="Your account role does not currently include access to this dashboard."
        />
        <p className="text-muted-foreground text-sm">
          Signed in role: {user?.role?.name ?? 'Unknown'}
        </p>
      </PageShell>
    );
  }

  return <>{children}</>;
}

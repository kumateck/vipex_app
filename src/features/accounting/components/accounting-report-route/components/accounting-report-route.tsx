import { PermissionKeys } from '@/shared/permissions/constants';
import { useAuthStore } from '@/stores/auth-store';
import { AccountingDisabledState, AccountingUnauthorizedState } from '../../accounting-shared';
import type { AccountingRouteReportKey } from '../types/accounting-report-route.types';
import { AccountingReportView } from './accounting-report-view';

/** Accounting report route: checks the accounting module and permission, then shows the report. */
export function AccountingReportRoute({ report }: { report: AccountingRouteReportKey }) {
  const user = useAuthStore((state) => state.user);

  if (!user?.company?.useAccounting) {
    return <AccountingDisabledState />;
  }

  if (!user.permissions?.includes(PermissionKeys.CanReadAccounting)) {
    return (
      <AccountingUnauthorizedState
        title="Accounting Reports Restricted"
        description="Your role does not include permission to view accounting reports and accounting master data."
      />
    );
  }

  return (
    <AccountingReportView
      report={report}
      companyId={user.company?.id ?? ''}
      defaultBranchId={user.branch?.id ?? ''}
      defaultLocationId={user.location?.id ?? ''}
    />
  );
}

import { UserType } from '@mobile/constants/user-types';
import type { SessionState } from '@mobile/types/auth';

/** "Rider", "Cashier", "Staff", or a dash. */
export function userTypeLabel(userType: unknown) {
  if (userType === UserType.RIDER) return 'Rider';
  if (userType === UserType.CASHIER) return 'Cashier';
  if (userType === UserType.STAFF) return 'Staff';
  return '-';
}

/** The account facts Me lists, in order; missing values read "-". */
export function accountRows(user: SessionState['user']): Array<[string, string]> {
  return [
    ['Email', user?.email || '-'],
    ['User type', userTypeLabel(user?.userType)],
    ['Role', user?.role?.name || '-'],
    ['Company', user?.company?.name || '-'],
    ['Branch', user?.branch?.name || '-'],
    ['Location', user?.location?.name || user?.branch?.location || '-'],
  ];
}

import { AuditEvidencePermissionKeys, PermissionKeys, ReportPermissionKeys } from './constants';
import { inferRequiredPermissionByPath } from './path-access-required';

export { inferReadPermissionByPath } from './path-access-read';
export { inferRequiredPermissionByPath } from './path-access-required';

export function hasRequiredPermissionForPath(
  pathname: string | undefined,
  grantedPermissions: Iterable<string>,
) {
  const requiredPermission = inferRequiredPermissionByPath(pathname);
  if (!requiredPermission) return true;

  const granted = new Set(grantedPermissions);
  if (pathname === '/cashier/my-daily-sales') {
    return (
      granted.has(PermissionKeys.CanReadCashierSessions) ||
      granted.has(PermissionKeys.CanViewReportCashierShifts)
    );
  }
  if (pathname === '/reports/audit/evidence') {
    return AuditEvidencePermissionKeys.some((permission) => granted.has(permission));
  }
  if (requiredPermission === PermissionKeys.CanCorrectParcelCustomers) {
    return (
      granted.has(PermissionKeys.CanCorrectParcelCustomers) ||
      granted.has(PermissionKeys.CanOverrideParcelCustomerDetails)
    );
  }
  if (requiredPermission === PermissionKeys.CanReadParcelStorageClearances) {
    return [
      PermissionKeys.CanReadParcelStorageClearances,
      PermissionKeys.CanRequestParcelStorageClearance,
      PermissionKeys.CanApproveParcelStorageClearance,
      PermissionKeys.CanExecuteParcelStorageClearance,
    ].some((permission) => granted.has(permission));
  }
  if (requiredPermission === PermissionKeys.CanReadReportsHub) {
    return ReportPermissionKeys.some((permissionKey) => granted.has(permissionKey));
  }
  if (requiredPermission === PermissionKeys.CanApproveRegisteredDevices) {
    // Legacy fallback: head-office CanUpdateUsers holders; the page and API also check head office.
    return (
      granted.has(PermissionKeys.CanApproveRegisteredDevices) ||
      granted.has(PermissionKeys.CanUpdateUsers)
    );
  }
  if (requiredPermission === PermissionKeys.CanPrintSelfServiceQrCode) {
    return (
      granted.has(PermissionKeys.CanPrintSelfServiceQrCode) ||
      granted.has(PermissionKeys.CanUpdateBranches)
    );
  }

  return granted.has(requiredPermission);
}

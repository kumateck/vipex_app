import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { PermissionKeys } from '@/shared/permissions/constants';
import { StockRequestsTable } from '../components/stock-requests-table';
import { ListPage } from '@/shared/layout';

/** Stock requests (ERP list template). Table, actions and permissions unchanged. */
export function StockRequestsListPage() {
  return (
    <ListPage
      title="Stock requests"
      description="Stock requests and their progress."
      actions={
        <>
          <PermissionGuard permissionKey={PermissionKeys.CanReadStockRequests}>
            <Button asChild variant="outline">
              <Link to="/inventory/stock-requests/issue">Issue queue</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/inventory/stock-requests/receive">Acknowledge queue</Link>
            </Button>
          </PermissionGuard>
          <PermissionGuard permissionKey={PermissionKeys.CanReadStockRequests}>
            <Button asChild variant="outline">
              <Link to="/inventory/stock-lots">Stock Lots</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/inventory/stock-reservations">Reservations</Link>
            </Button>
          </PermissionGuard>
          <PermissionGuard permissionKey={PermissionKeys.CanReadStockRequests}>
            <Button asChild variant="outline">
              <Link to="/inventory/stock-reservations/exceptions">Exceptions</Link>
            </Button>
          </PermissionGuard>
          <PermissionGuard permissionKey={PermissionKeys.CanCreateStockRequest}>
            <Button asChild>
              <Link to="/inventory/stock-requests/new">New stock request</Link>
            </Button>
          </PermissionGuard>
        </>
      }
    >
      <StockRequestsTable />
    </ListPage>
  );
}

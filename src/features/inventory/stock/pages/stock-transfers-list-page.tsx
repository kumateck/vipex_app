import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { PermissionKeys } from '@/shared/permissions/constants';
import { StockTransfersTable } from '../components/stock-transfers-table';
import { ListPage } from '@/shared/layout';

/** Stock transfers (ERP list template). Table, actions and permissions unchanged. */
export function StockTransfersListPage() {
  return (
    <ListPage
      title="Stock transfers"
      description="Stock moving between locations."
      actions={
        <>
          <PermissionGuard permissionKey={PermissionKeys.CanCreateStockRequest}>
            <Button asChild>
              <Link to="/inventory/stock-requests/new">New stock request</Link>
            </Button>
          </PermissionGuard>
        </>
      }
    >
      <StockTransfersTable />
    </ListPage>
  );
}

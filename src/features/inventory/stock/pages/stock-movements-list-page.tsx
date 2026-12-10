import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { PermissionKeys } from '@/shared/permissions/constants';
import { StockMovementsTable } from '../components/stock-movements-table';
import { ListPage } from '@/shared/layout';

/** Stock movements (ERP list template). Table, actions and permissions unchanged. */
export function StockMovementsListPage() {
  return (
    <ListPage
      title="Stock movements"
      description="Stock movements posted to inventory."
      actions={
        <>
          <PermissionGuard permissionKey={PermissionKeys.CanCreateStockMovement}>
            <Button asChild>
              <Link to="/inventory/stock-movements/new">New stock movement</Link>
            </Button>
          </PermissionGuard>
        </>
      }
    >
      <StockMovementsTable />
    </ListPage>
  );
}

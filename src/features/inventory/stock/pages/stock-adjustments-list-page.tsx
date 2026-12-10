import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { PermissionKeys } from '@/shared/permissions/constants';
import { StockAdjustmentsTable } from '../components/stock-adjustments-table';
import { ListPage } from '@/shared/layout';

/** Stock adjustments (ERP list template). Table, actions and permissions unchanged. */
export function StockAdjustmentsListPage() {
  return (
    <ListPage
      title="Stock adjustments"
      description="Corrections to stock quantities."
      actions={
        <>
          <PermissionGuard permissionKey={PermissionKeys.CanCreateStockAdjustment}>
            <Button asChild>
              <Link to="/inventory/stock-adjustments/new">New stock adjustment</Link>
            </Button>
          </PermissionGuard>
        </>
      }
    >
      <StockAdjustmentsTable />
    </ListPage>
  );
}

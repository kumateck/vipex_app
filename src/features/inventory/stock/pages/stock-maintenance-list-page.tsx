import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { PermissionKeys } from '@/shared/permissions/constants';
import { StockMaintenanceTable } from '../components/stock-maintenance-table';
import { ListPage } from '@/shared/layout';

/** Stock maintenance (ERP list template). Table, actions and permissions unchanged. */
export function StockMaintenanceListPage() {
  return (
    <ListPage
      title="Stock maintenance"
      description="Maintenance records for stock items."
      actions={
        <>
          <PermissionGuard permissionKey={PermissionKeys.CanCreateStockMaintenanceRecord}>
            <Button asChild>
              <Link to="/inventory/stock-maintenance/new">New maintenance record</Link>
            </Button>
          </PermissionGuard>
        </>
      }
    >
      <StockMaintenanceTable />
    </ListPage>
  );
}

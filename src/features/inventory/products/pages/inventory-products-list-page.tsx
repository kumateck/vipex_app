import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { PermissionKeys } from '@/shared/permissions/constants';
import { InventoryProductsTable } from '../components/inventory-products-table';
import { ListPage } from '@/shared/layout';

/** Inventory products (ERP list template). Table, actions and permissions unchanged. */
export function InventoryProductsListPage() {
  return (
    <ListPage
      title="Inventory products"
      description="Products held in inventory."
      actions={
        <>
          <PermissionGuard permissionKey={PermissionKeys.CanCreateProduct}>
            <Button asChild>
              <Link to="/inventory/products/new">New inventory product</Link>
            </Button>
          </PermissionGuard>
        </>
      }
    >
      <InventoryProductsTable />
    </ListPage>
  );
}

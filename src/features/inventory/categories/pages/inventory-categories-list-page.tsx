import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { PermissionKeys } from '@/shared/permissions/constants';
import { InventoryCategoriesTable } from '../components/inventory-categories-table';
import { ListPage } from '@/shared/layout';

/** Inventory categories (ERP list template). Table, actions and permissions unchanged. */
export function InventoryCategoriesListPage() {
  return (
    <ListPage
      title="Inventory categories"
      description="Categories used to group inventory products."
      actions={
        <>
          <PermissionGuard permissionKey={PermissionKeys.CanCreateProductCategory}>
            <Button asChild>
              <Link to="/inventory/categories/new">New category</Link>
            </Button>
          </PermissionGuard>
        </>
      }
    >
      <InventoryCategoriesTable />
    </ListPage>
  );
}

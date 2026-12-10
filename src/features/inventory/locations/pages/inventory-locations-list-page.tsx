import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { PermissionKeys } from '@/shared/permissions/constants';
import { InventoryLocationsTable } from '../components/inventory-locations-table';
import { ListPage } from '@/shared/layout';

/** Inventory locations (ERP list template). Table, actions and permissions unchanged. */
export function InventoryLocationsListPage() {
  return (
    <ListPage
      title="Inventory locations"
      description="Places where inventory is held."
      actions={
        <>
          <PermissionGuard permissionKey={PermissionKeys.CanCreateInventoryLocation}>
            <Button asChild>
              <Link to="/inventory/locations/new">New inventory location</Link>
            </Button>
          </PermissionGuard>
        </>
      }
    >
      <InventoryLocationsTable />
    </ListPage>
  );
}

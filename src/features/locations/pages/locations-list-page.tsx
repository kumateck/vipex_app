import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { ListPage } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import { LocationsTable } from '../components/locations-table';

export function LocationsListPage() {
  return (
    <ListPage
      title="Locations"
      description="Sending and receiving locations under each branch."
      actions={
        <PermissionGuard permissionKey={PermissionKeys.CanCreateLocations}>
          <Button asChild>
            <Link to="/locations/new">New location</Link>
          </Button>
        </PermissionGuard>
      }
    >
      <LocationsTable />
    </ListPage>
  );
}

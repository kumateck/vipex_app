import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { ListPage } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import { BranchesTable } from '../components/branches-table';

export function BranchesListPage() {
  return (
    <ListPage
      title="Branches"
      description="Company branches, their codes and contact details."
      actions={
        <PermissionGuard permissionKey={PermissionKeys.CanCreateBranches}>
          <Button asChild>
            <Link to="/branches/new">New branch</Link>
          </Button>
        </PermissionGuard>
      }
    >
      <BranchesTable />
    </ListPage>
  );
}

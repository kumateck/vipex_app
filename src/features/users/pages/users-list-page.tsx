import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { ListPage } from '@/shared/layout';
import { PermissionKeys } from '@/shared/permissions/constants';
import { UsersTable } from '../components/users-table';

interface UsersListPageProps {
  title?: string;
  status?: number | null;
  statuses?: string | null;
  headerLeft?: ReactNode;
}

export function UsersListPage({
  title = 'Users',
  status = null,
  statuses = null,
  headerLeft,
}: UsersListPageProps = {}) {
  return (
    <ListPage
      title={title}
      aboveTable={headerLeft}
      actions={
        <PermissionGuard permissionKey={PermissionKeys.CanCreateUsers}>
          <Button asChild>
            <Link to="/users/new">New user</Link>
          </Button>
        </PermissionGuard>
      }
    >
      <UsersTable status={status} statuses={statuses} />
    </ListPage>
  );
}

import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { ServerDataTable } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import type { Role } from '../../api/rbac.api';
import { useRolesPage } from '../../hooks/use-roles-page';
import { createRoleColumns } from '../role-columns';
import { RoleCreateDialog } from './role-create-dialog';
import { RoleRenameDialog } from './role-rename-dialog';
import { RolesDeleteDialog } from './roles-delete-dialog';

const getRowId = (role: Role) => role.id;

export function RolesPageContent() {
  const page = useRolesPage();
  const { table, openRenameDialog, openPermissionsPage, setRoleToDelete, canManageRoles } = page;
  const searching = table.search.trim() !== '';
  const columns = useMemo(
    () =>
      createRoleColumns({
        onRename: openRenameDialog,
        onManagePermissions: openPermissionsPage,
        onDelete: setRoleToDelete,
        canManage: canManageRoles,
      }),
    [canManageRoles, openPermissionsPage, openRenameDialog, setRoleToDelete],
  );

  return (
    <ListPage
      title="Roles"
      description="Roles group permissions; assign them to users."
      actions={canManageRoles ? <Button onClick={page.openCreateDialog}>New role</Button> : null}
    >
      <ServerDataTable
        label="Roles"
        tableId="roles"
        columns={columns}
        getRowId={getRowId}
        sorting={table.sorting}
        onSortingChange={table.onSortingChange}
        emptyTitle={searching ? 'No roles match this search' : 'No roles yet'}
        toolbar={
          <FilterBar
            search={{ value: table.search, onChange: table.setSearch, placeholder: 'Search roles' }}
            active={searching}
            onReset={() => table.setSearch('')}
          />
        }
        {...page.tableProps}
      />

      <RoleCreateDialog
        open={page.isCreateOpen}
        onOpenChange={page.setIsCreateOpen}
        createMode={page.createMode}
        onCreateModeChange={page.setCreateMode}
        duplicateRoleId={page.duplicateRoleId}
        onDuplicateRoleIdChange={page.setDuplicateRoleId}
        roleOptions={page.roleOptions}
        loadingRoleOptions={page.isLoadingRoleOptions}
        loadingDuplicatePermissions={false}
        roleName={page.roleNameInput}
        onRoleNameChange={page.setRoleNameInput}
        submitting={page.isCreatingRole}
        onSubmit={page.handleCreateRole}
      />

      <RoleRenameDialog
        open={page.isRenameOpen}
        onOpenChange={page.setIsRenameOpen}
        roleName={page.roleNameInput}
        onRoleNameChange={page.setRoleNameInput}
        submitting={page.isUpdatingRole}
        onSubmit={page.handleRenameRole}
      />

      <RolesDeleteDialog
        open={Boolean(page.roleToDelete)}
        roleName={page.roleToDelete?.name}
        onOpenChange={(open) => (!open ? setRoleToDelete(null) : null)}
        onConfirm={() => {
          if (!page.roleToDelete) return;
          void page.handleDeleteRole(page.roleToDelete);
        }}
      />
    </ListPage>
  );
}

import { useMemo } from 'react';
import { USER_TYPES, USER_TYPE_LABELS } from '@/shared/access/constants';
import { ServerDataTable } from '@/shared/datatable';
import { FilterBar, FilterSelect } from '@/shared/layout';
import { UserEmployeeLinkDialog } from '../dialogs/user-employee-link-dialog';
import { useUsersList } from '../hooks/use-users-list';
import type { User } from '../types/user.types';
import { createUserColumns } from './user-columns';

interface UsersTableProps {
  status?: number | null;
  statuses?: string | null;
}

const getRowId = (user: User) => user.id;
const USER_TYPE_OPTIONS = USER_TYPES.map((type) => ({
  value: String(type),
  label: USER_TYPE_LABELS[type],
}));

export function UsersTable({ status = null, statuses = null }: UsersTableProps) {
  const list = useUsersList(status, statuses);
  const { table, resendInvite, toggleStatus, setEmployeeLinkUser } = list;
  const columns = useMemo(
    () =>
      createUserColumns({
        isResendingInvite: list.isResendingInvite,
        isUpdatingStatus: list.isUpdatingStatus,
        onResendInvite: (user) => void resendInvite(user),
        onToggleStatus: (user) => void toggleStatus(user),
        onLinkEmployee: setEmployeeLinkUser,
      }),
    [
      list.isResendingInvite,
      list.isUpdatingStatus,
      resendInvite,
      setEmployeeLinkUser,
      toggleStatus,
    ],
  );

  return (
    <>
      <ServerDataTable
        label="Users"
        tableId="users"
        columns={columns}
        getRowId={getRowId}
        sorting={table.sorting}
        onSortingChange={table.onSortingChange}
        columnToggle
        emptyTitle={list.filtered ? 'No users match these filters' : 'No users found'}
        toolbar={
          <FilterBar
            search={{ value: table.search, onChange: table.setSearch, placeholder: 'Search users' }}
            active={list.filtered}
            onReset={list.reset}
          >
            <FilterSelect
              label="Role"
              allLabel="All roles"
              value={list.roleId}
              onChange={list.setRoleId}
              options={list.roleOptions}
            />
            <FilterSelect
              label="User type"
              allLabel="All user types"
              value={list.userType}
              onChange={list.setUserType}
              options={USER_TYPE_OPTIONS}
            />
          </FilterBar>
        }
        {...list.tableProps}
      />
      {list.employeeLinkUser ? (
        <UserEmployeeLinkDialog
          key={list.employeeLinkUser.id}
          user={list.employeeLinkUser}
          onClose={() => setEmployeeLinkUser(null)}
        />
      ) : null}
    </>
  );
}

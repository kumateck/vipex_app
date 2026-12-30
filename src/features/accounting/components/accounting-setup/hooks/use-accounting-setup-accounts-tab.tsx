import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useMemo, useState } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { EllipsisVertical } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { AccountClass } from '@/db/schemas/enums';
import type { AuthUser } from '@/stores/auth-store';
import {
  type AccountMutationInput,
  type AccountRow,
  useCreateAccountMutation,
  useDeleteAccountMutation,
  useListAccountsQuery,
  useUpdateAccountMutation,
} from '../../../api';
import { StatusBadge } from '../../accounting-shared';
import type { SetupAccess } from '../types/accounting-setup.types';
import { accountClassLabel, createEmptyAccountForm } from '../utils/accounting-setup-utils';
import { accountFormSchema, fromAccountValues, toAccountValues } from '../utils/setup-form-values';
import { useWatch } from 'react-hook-form';
import { useEntityForm } from '@/shared/forms';

export function useAccountingSetupAccountsTab({
  companyId,
  access,
  user: _user,
}: {
  companyId: string;
  access: SetupAccess;
  user: AuthUser;
}) {
  const form = useEntityForm({
    schema: accountFormSchema,
    defaultValues: toAccountValues(createEmptyAccountForm(companyId)),
  });
  const [watchedClass, watchedPostable] = useWatch({
    control: form.control,
    name: ['accountClass', 'isPostable'],
  });
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteAccountDialogOpen, setIsDeleteAccountDialogOpen] = useState(false);
  const [removeLinkedCategoryOnDelete, setRemoveLinkedCategoryOnDelete] = useState(false);

  const {
    data: accounts = [],
    isFetching,
    refetch,
  } = useListAccountsQuery({ companyId }, { skip: !companyId || !access.canRead });

  const [createAccount, { isLoading: isCreatingAccount }] = useCreateAccountMutation();
  const [updateAccount, { isLoading: isUpdatingAccount }] = useUpdateAccountMutation();
  const [deleteAccount, { isLoading: isDeletingAccount }] = useDeleteAccountMutation();

  const accountNameById = useMemo(
    () => new Map(accounts.map((account) => [account.id, `${account.code} - ${account.name}`])),
    [accounts],
  );

  const parentAccountOptions = accounts.filter((account) => account.active);
  const canLinkExpenseCategory =
    Number(watchedClass) === AccountClass.EXPENSE && watchedPostable === 'true';

  function resetAccountForm() {
    setEditingAccountId(null);
    setRemoveLinkedCategoryOnDelete(false);
    form.reset(toAccountValues(createEmptyAccountForm(companyId)));
  }

  function openCreateForm() {
    resetAccountForm();
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
  }

  function handleEditAccount(account: AccountRow) {
    if (!access.canUpdate) {
      toast.error('You do not have permission to edit accounts');
      return;
    }

    setEditingAccountId(account.id);
    setRemoveLinkedCategoryOnDelete(false);
    form.reset(
      toAccountValues({
        companyId,
        code: account.code,
        name: account.name,
        label: account.label ?? '',
        accountClass: account.accountClass,
        parentAccountId: account.parentAccountId ?? null,
        isPostable: account.isPostable,
        active: account.active,
        syncLinkedCategory: true,
      }),
    );
    setIsFormOpen(true);
  }

  /** Checked payload, or `null` after telling the user what is wrong. */
  function buildAccountPayload() {
    if (editingAccountId ? !access.canUpdate : !access.canCreate) {
      toast.error(
        editingAccountId
          ? 'You do not have permission to update accounts'
          : 'You do not have permission to create accounts',
      );
      return null;
    }

    if (!companyId) {
      toast.error('Authenticated company is required');
      return null;
    }

    const accountForm = fromAccountValues(form.getValues(), companyId);
    const payload: AccountMutationInput = {
      ...accountForm,
      companyId,
      code: accountForm.code.trim(),
      name: accountForm.name.trim(),
      label: accountForm.label?.trim() || null,
      parentAccountId: accountForm.parentAccountId || null,
    };

    if (!payload.code || !payload.name) {
      toast.error('Account code and name are required');
      return null;
    }
    return payload;
  }

  async function handleSaveAccount() {
    const payload = buildAccountPayload();
    if (!payload) return;

    try {
      if (editingAccountId) {
        await updateAccount({ id: editingAccountId, body: payload }).unwrap();
        toast.success('Account updated');
      } else {
        await createAccount(payload).unwrap();
        toast.success('Account created');
      }
      closeForm();
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to save account');
    }
  }

  async function handleDeleteAccount() {
    if (!access.canDelete) {
      toast.error('You do not have permission to delete accounts');
      return;
    }
    if (!companyId || !editingAccountId) {
      toast.error('Select an account first');
      return;
    }

    try {
      await deleteAccount({
        id: editingAccountId,
        companyId,
        removeLinkedCategory: removeLinkedCategoryOnDelete,
      }).unwrap();
      toast.success('Account deleted');
      setIsDeleteAccountDialogOpen(false);
      closeForm();
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to delete account');
    }
  }

  const columns = useMemo<VxColumnDef<AccountRow>[]>(() => {
    const parentName = (row: AccountRow) =>
      row.parentAccountId ? (accountNameById.get(row.parentAccountId) ?? row.parentAccountId) : '-';
    return [
      {
        id: 'code',
        header: 'Account',
        // Code first so sorting still orders by code; name and label stay searchable.
        accessorFn: (row) => `${row.code} ${row.name} ${row.label ?? ''}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Code', value: row.original.code, strong: true },
              { label: 'Name', value: row.original.name },
              { label: 'Label', value: row.original.label || '-' },
            ]}
          />
        ),
      },
      {
        id: 'accountClass',
        header: 'Classification',
        accessorFn: (row) => `${accountClassLabel(row.accountClass)} ${parentName(row)}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Class', value: accountClassLabel(row.original.accountClass), strong: true },
              { label: 'Parent', value: parentName(row.original) },
              {
                label: 'Posting',
                value: (
                  <StatusBadge
                    label={row.original.isPostable ? 'Postable' : 'Summary'}
                    tone="outline"
                  />
                ),
              },
            ]}
          />
        ),
      },
      {
        id: 'active',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge label={row.original.active ? 'Active' : 'Inactive'} tone="secondary" />
        ),
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                disabled={!access.canUpdate}
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleEditAccount(row.original)}>
                Edit
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ];
  }, [access.canUpdate, accountNameById]);

  return {
    access,
    form,
    accounts,
    canLinkExpenseCategory,
    columns,
    companyId,
    editingAccountId,
    isCreatingAccount,
    isDeleteAccountDialogOpen,
    isDeletingAccount,
    isFetching,
    isUpdatingAccount,
    parentAccountOptions,
    removeLinkedCategoryOnDelete,
    isFormOpen,
    openCreateForm,
    closeForm,
    canSaveForm: () => buildAccountPayload() !== null,
    setIsDeleteAccountDialogOpen,
    setRemoveLinkedCategoryOnDelete,
    handleDeleteAccount,
    handleSaveAccount,
  };
}

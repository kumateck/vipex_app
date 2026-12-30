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
  type CompanyBankAccountMutationInput,
  type CompanyBankAccountRow,
  useCreateCompanyBankAccountMutation,
  useDeleteCompanyBankAccountMutation,
  useListAccountsQuery,
  useListCompanyBankAccountsQuery,
  useUpdateCompanyBankAccountMutation,
} from '../../../api';
import { StatusBadge } from '../../accounting-shared';
import type { SetupAccess } from '../types/accounting-setup.types';
import { createEmptyBankAccountForm } from '../utils/accounting-setup-utils';
import {
  bankAccountFormSchema,
  fromBankAccountValues,
  toBankAccountValues,
} from '../utils/setup-form-values';
import { useEntityForm } from '@/shared/forms';

export function useAccountingSetupBankAccountsTab({
  companyId,
  access,
  user: _user,
}: {
  companyId: string;
  access: SetupAccess;
  user: AuthUser;
}) {
  const form = useEntityForm({
    schema: bankAccountFormSchema,
    defaultValues: toBankAccountValues(createEmptyBankAccountForm(companyId)),
  });
  const [editingBankAccountId, setEditingBankAccountId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { data: accounts = [] } = useListAccountsQuery(
    { companyId },
    { skip: !companyId || !access.canRead },
  );
  const {
    data: companyBankAccounts = [],
    isFetching,
    refetch,
  } = useListCompanyBankAccountsQuery({ companyId }, { skip: !companyId || !access.canRead });

  const [createCompanyBankAccount, { isLoading: isCreatingCompanyBankAccount }] =
    useCreateCompanyBankAccountMutation();
  const [updateCompanyBankAccount, { isLoading: isUpdatingCompanyBankAccount }] =
    useUpdateCompanyBankAccountMutation();
  const [deleteCompanyBankAccount, { isLoading: isDeletingCompanyBankAccount }] =
    useDeleteCompanyBankAccountMutation();

  const accountNameById = useMemo(
    () => new Map(accounts.map((account) => [account.id, `${account.code} - ${account.name}`])),
    [accounts],
  );

  const postableAssetAccounts = accounts.filter(
    (account) =>
      account.active && account.isPostable && account.accountClass === AccountClass.ASSET,
  );

  function resetBankAccountForm() {
    setEditingBankAccountId(null);
    form.reset(toBankAccountValues(createEmptyBankAccountForm(companyId)));
  }

  function openCreateForm() {
    resetBankAccountForm();
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
  }

  function handleEditBankAccount(account: CompanyBankAccountRow) {
    if (!access.canUpdate) {
      toast.error('You do not have permission to edit company bank accounts');
      return;
    }

    setEditingBankAccountId(account.id);
    form.reset(
      toBankAccountValues({
        companyId,
        accountId: account.accountId,
        name: account.name,
        bankName: account.bankName ?? '',
        branchName: account.branchName ?? '',
        accountNumberMasked: account.accountNumberMasked ?? '',
        active: account.active,
      }),
    );
    setIsFormOpen(true);
  }

  /** Checked payload, or `null` after telling the user what is wrong. */
  function buildBankAccountPayload() {
    if (editingBankAccountId ? !access.canUpdate : !access.canCreate) {
      toast.error(
        editingBankAccountId
          ? 'You do not have permission to update company bank accounts'
          : 'You do not have permission to create company bank accounts',
      );
      return null;
    }

    if (!companyId) {
      toast.error('Authenticated company is required');
      return null;
    }

    const bankAccountForm = fromBankAccountValues(form.getValues(), companyId);
    const payload: CompanyBankAccountMutationInput = {
      companyId,
      accountId: bankAccountForm.accountId,
      name: bankAccountForm.name.trim(),
      bankName: bankAccountForm.bankName?.trim() || null,
      branchName: bankAccountForm.branchName?.trim() || null,
      accountNumberMasked: bankAccountForm.accountNumberMasked?.trim() || null,
      active: bankAccountForm.active,
    };

    if (!payload.accountId || !payload.name) {
      toast.error('Mapped account and display name are required');
      return null;
    }
    return payload;
  }

  async function handleSaveBankAccount() {
    const payload = buildBankAccountPayload();
    if (!payload) return;

    try {
      if (editingBankAccountId) {
        await updateCompanyBankAccount({ id: editingBankAccountId, body: payload }).unwrap();
        toast.success('Company bank account updated');
      } else {
        await createCompanyBankAccount(payload).unwrap();
        toast.success('Company bank account created');
      }
      closeForm();
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to save company bank account');
    }
  }

  async function handleDeleteBankAccount() {
    if (!access.canDelete) {
      toast.error('You do not have permission to delete company bank accounts');
      return;
    }

    if (!companyId || !editingBankAccountId) {
      toast.error('Select a company bank account first');
      return;
    }

    try {
      await deleteCompanyBankAccount({ id: editingBankAccountId, companyId }).unwrap();
      toast.success('Company bank account deleted');
      closeForm();
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to delete company bank account');
    }
  }

  const columns = useMemo<VxColumnDef<CompanyBankAccountRow>[]>(
    () => [
      {
        id: 'name',
        header: 'Account',
        accessorFn: (row) => `${row.name} ${row.accountNumberMasked ?? ''}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.name, strong: true },
              { label: 'Account no.', value: row.original.accountNumberMasked },
            ]}
          />
        ),
      },
      {
        id: 'bankName',
        header: 'Bank',
        accessorFn: (row) => `${row.bankName ?? ''} ${row.branchName ?? ''}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Bank', value: row.original.bankName, strong: true },
              { label: 'Branch', value: row.original.branchName },
            ]}
          />
        ),
      },
      {
        id: 'ledger',
        header: 'Ledger',
        accessorFn: (row) => accountNameById.get(row.accountId) ?? row.accountId,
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
              <DropdownMenuItem onClick={() => handleEditBankAccount(row.original)}>
                Edit
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [access.canUpdate, accountNameById],
  );

  return {
    access,
    form,
    columns,
    companyBankAccounts,
    editingBankAccountId,
    isCreatingCompanyBankAccount,
    isDeletingCompanyBankAccount,
    isFetching,
    isUpdatingCompanyBankAccount,
    postableAssetAccounts,
    isFormOpen,
    openCreateForm,
    closeForm,
    canSaveForm: () => buildBankAccountPayload() !== null,
    handleDeleteBankAccount,
    handleSaveBankAccount,
  };
}

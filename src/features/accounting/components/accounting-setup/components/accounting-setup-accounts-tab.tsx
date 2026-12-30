import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMemo } from 'react';
import type { FormFieldConfig } from '@/shared/forms';
import type { AuthUser } from '@/stores/auth-store';
import { AccountingClientTable, AccountingTableSection } from '../../accounting-table';
import { AccountingSetupDeleteAccountDialog } from '../dialogs/accounting-setup-delete-account-dialog';
import { useAccountingSetupAccountsTab } from '../hooks/use-accounting-setup-accounts-tab';
import type { SetupAccess } from '../types/accounting-setup.types';
import { ACCOUNT_CLASS_OPTIONS, NO_PARENT } from '../utils/accounting-setup-utils';
import { ACTIVE_OPTIONS, type AccountFormValues } from '../utils/setup-form-values';
import { SetupFormDialog } from '../dialogs/setup-form-dialog';
import { AccountingSetupHistoryCard } from './accounting-setup-history-card';

const getRowId = (row: { id: string }) => row.id;

const POSTING_OPTIONS = [
  { value: 'true', label: 'Postable account' },
  { value: 'false', label: 'Summary account' },
];

export function AccountingSetupAccountsTab({
  companyId,
  access,
  user,
}: {
  companyId: string;
  access: SetupAccess;
  user: AuthUser;
}) {
  const tab = useAccountingSetupAccountsTab({ companyId, access, user });
  const editing = Boolean(tab.editingAccountId);

  const fields = useMemo<FormFieldConfig<AccountFormValues>[]>(
    () => [
      { name: 'code', label: 'Code', type: 'text', placeholder: '4000', required: true },
      { name: 'name', label: 'Name', type: 'text', placeholder: 'Parcel Revenue', required: true },
      {
        name: 'label',
        label: 'Label (Category Name)',
        type: 'text',
        placeholder: 'Fuel',
        description: 'Used as the linked expense category name when category sync is enabled.',
      },
      {
        name: 'accountClass',
        label: 'Account Class',
        type: 'select',
        placeholder: 'Select account class',
        options: ACCOUNT_CLASS_OPTIONS,
      },
      {
        name: 'parentAccountId',
        label: 'Parent Account',
        type: 'select',
        placeholder: 'Optional parent account',
        options: [
          { value: NO_PARENT, label: 'No parent' },
          ...tab.parentAccountOptions
            .filter((account) => account.id !== tab.editingAccountId)
            .map((account) => ({ value: account.id, label: `${account.code} - ${account.name}` })),
        ],
      },
      { name: 'isPostable', label: 'Posting Type', type: 'select', options: POSTING_OPTIONS },
      { name: 'active', label: 'Status', type: 'select', options: ACTIVE_OPTIONS },
      {
        name: 'syncLinkedCategory',
        label: 'Category Sync',
        type: 'checkbox',
        span: 2,
        disabled: !tab.canLinkExpenseCategory,
        description: tab.canLinkExpenseCategory
          ? 'Keep linked expense category aligned with account code and label on save.'
          : 'Enable for postable expense accounts to sync a linked expense category.',
      },
    ],
    [tab.canLinkExpenseCategory, tab.editingAccountId, tab.parentAccountOptions],
  );

  return (
    <div className="space-y-layout">
      <AccountingTableSection
        title="Chart of Accounts"
        description="Review the configured chart of accounts and select a row to edit it."
        actions={
          tab.access.canCreate ? (
            <Button type="button" onClick={tab.openCreateForm}>
              <Plus aria-hidden="true" />
              New Account
            </Button>
          ) : null
        }
      >
        <AccountingClientTable
          label="Accounts"
          tableId="chart-of-accounts"
          columns={tab.columns}
          getRowId={getRowId}
          rows={tab.accounts}
          loading={tab.isFetching && tab.accounts.length === 0}
          refreshing={tab.isFetching && tab.accounts.length > 0}
          searchPlaceholder="Search accounts"
          emptyTitle="No accounts yet"
        />
      </AccountingTableSection>

      <SetupFormDialog
        open={tab.isFormOpen}
        onClose={tab.closeForm}
        editing={editing}
        entityLabel="account"
        form={tab.form}
        title={editing ? 'Edit Account' : 'New Account'}
        description="Set the account code, class, posting behavior, and whether the account is active."
        note={
          editing
            ? 'Delete is only allowed when the account has no journal activity, no setup mappings, no petty cash fund, and no child accounts.'
            : undefined
        }
        fields={fields}
        saveLabel={editing ? 'Update Account' : 'Create Account'}
        saving={tab.isCreatingAccount || tab.isUpdatingAccount}
        saveDisabled={
          tab.isCreatingAccount ||
          tab.isUpdatingAccount ||
          (editing ? !tab.access.canUpdate : !tab.access.canCreate)
        }
        onValidate={tab.canSaveForm}
        onSave={() => void tab.handleSaveAccount()}
        deleteAction={
          editing && tab.access.canDelete
            ? {
                label: 'Delete Account',
                disabled: tab.isDeletingAccount,
                onClick: () => tab.setIsDeleteAccountDialogOpen(true),
              }
            : null
        }
        history={
          tab.editingAccountId ? (
            <AccountingSetupHistoryCard
              entityType="accounting_account"
              entityId={tab.editingAccountId}
              entityLabel="Account"
            />
          ) : null
        }
      />

      <AccountingSetupDeleteAccountDialog
        open={tab.isDeleteAccountDialogOpen}
        onOpenChange={tab.setIsDeleteAccountDialogOpen}
        removeLinkedCategoryOnDelete={tab.removeLinkedCategoryOnDelete}
        onRemoveLinkedCategoryOnDeleteChange={tab.setRemoveLinkedCategoryOnDelete}
        isDeletingAccount={tab.isDeletingAccount}
        canDeleteAccount={tab.access.canDelete}
        onDeleteAccount={() => void tab.handleDeleteAccount()}
      />
    </div>
  );
}

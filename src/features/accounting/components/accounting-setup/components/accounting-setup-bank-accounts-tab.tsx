import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMemo } from 'react';
import type { FormFieldConfig } from '@/shared/forms';
import type { AuthUser } from '@/stores/auth-store';
import { AccountingClientTable, AccountingTableSection } from '../../accounting-table';
import { useAccountingSetupBankAccountsTab } from '../hooks/use-accounting-setup-bank-accounts-tab';
import type { SetupAccess } from '../types/accounting-setup.types';
import { ACTIVE_OPTIONS, type BankAccountFormValues } from '../utils/setup-form-values';
import { SetupFormDialog } from '../dialogs/setup-form-dialog';
import { AccountingSetupHistoryCard } from './accounting-setup-history-card';

const getRowId = (row: { id: string }) => row.id;

export function AccountingSetupBankAccountsTab({
  companyId,
  access,
  user,
}: {
  companyId: string;
  access: SetupAccess;
  user: AuthUser;
}) {
  const tab = useAccountingSetupBankAccountsTab({ companyId, access, user });
  const editing = Boolean(tab.editingBankAccountId);

  const fields = useMemo<FormFieldConfig<BankAccountFormValues>[]>(
    () => [
      {
        name: 'name',
        label: 'Display Name',
        type: 'text',
        placeholder: 'Main Operations Account',
        required: true,
      },
      {
        name: 'accountId',
        label: 'Mapped Ledger Account',
        type: 'select',
        required: true,
        placeholder: 'Select an asset account',
        options: tab.postableAssetAccounts.map((account) => ({
          value: account.id,
          label: `${account.code} - ${account.name}`,
        })),
      },
      { name: 'bankName', label: 'Bank Name', type: 'text', placeholder: 'GCB Bank' },
      {
        name: 'branchName',
        label: 'Bank Branch',
        type: 'text',
        placeholder: 'Head Office Branch',
      },
      {
        name: 'accountNumberMasked',
        label: 'Masked Account Number',
        type: 'text',
        placeholder: '****1234',
      },
      { name: 'active', label: 'Status', type: 'select', options: ACTIVE_OPTIONS },
    ],
    [tab.postableAssetAccounts],
  );

  return (
    <div className="space-y-layout">
      <AccountingTableSection
        title="Company Bank Accounts"
        description="These accounts represent company-level banking, not branch-level petty cash."
        actions={
          tab.access.canCreate ? (
            <Button type="button" onClick={tab.openCreateForm}>
              <Plus aria-hidden="true" />
              New Bank Account
            </Button>
          ) : null
        }
      >
        <AccountingClientTable
          label="Bank accounts"
          tableId="company-bank-accounts"
          columns={tab.columns}
          getRowId={getRowId}
          rows={tab.companyBankAccounts}
          loading={tab.isFetching && tab.companyBankAccounts.length === 0}
          refreshing={tab.isFetching && tab.companyBankAccounts.length > 0}
          searchPlaceholder="Search bank accounts"
          emptyTitle="No bank accounts yet"
        />
      </AccountingTableSection>

      <SetupFormDialog
        open={tab.isFormOpen}
        onClose={tab.closeForm}
        editing={editing}
        entityLabel="bank account"
        form={tab.form}
        title={editing ? 'Edit Company Bank Account' : 'New Company Bank Account'}
        description="Register the head-office bank accounts that accounting and expense payments can post against."
        fields={fields}
        saveLabel={editing ? 'Update Bank Account' : 'Create Bank Account'}
        saving={tab.isCreatingCompanyBankAccount || tab.isUpdatingCompanyBankAccount}
        saveDisabled={
          tab.isCreatingCompanyBankAccount ||
          tab.isUpdatingCompanyBankAccount ||
          (editing ? !tab.access.canUpdate : !tab.access.canCreate)
        }
        onValidate={tab.canSaveForm}
        onSave={() => void tab.handleSaveBankAccount()}
        deleteAction={
          editing && tab.access.canDelete
            ? {
                label: 'Delete Bank Account',
                disabled: tab.isDeletingCompanyBankAccount,
                onClick: () => void tab.handleDeleteBankAccount(),
                confirmDescription: 'This cannot be undone.',
              }
            : null
        }
        history={
          tab.editingBankAccountId ? (
            <AccountingSetupHistoryCard
              entityType="company_bank_account"
              entityId={tab.editingBankAccountId}
              entityLabel="Bank Account"
            />
          ) : null
        }
      />
    </div>
  );
}

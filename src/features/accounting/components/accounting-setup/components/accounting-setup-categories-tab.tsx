import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMemo } from 'react';
import type { FormFieldConfig } from '@/shared/forms';
import type { AuthUser } from '@/stores/auth-store';
import { AccountingClientTable, AccountingTableSection } from '../../accounting-table';
import { useAccountingSetupCategoriesTab } from '../hooks/use-accounting-setup-categories-tab';
import type { SetupAccess } from '../types/accounting-setup.types';
import { ACTIVE_OPTIONS, type CategoryFormValues } from '../utils/setup-form-values';
import { SetupFormDialog } from '../dialogs/setup-form-dialog';
import { AccountingSetupHistoryCard } from './accounting-setup-history-card';

const getRowId = (row: { id: string }) => row.id;

export function AccountingSetupCategoriesTab({
  companyId,
  access,
  user,
}: {
  companyId: string;
  access: SetupAccess;
  user: AuthUser;
}) {
  const tab = useAccountingSetupCategoriesTab({ companyId, access, user });
  const editing = Boolean(tab.editingExpenseCategoryId);

  const fields = useMemo<FormFieldConfig<CategoryFormValues>[]>(
    () => [
      { name: 'code', label: 'Code', type: 'text', placeholder: 'FUEL', required: true },
      { name: 'name', label: 'Name', type: 'text', placeholder: 'Fuel', required: true },
      {
        name: 'accountId',
        label: 'Mapped Account',
        type: 'select',
        required: true,
        placeholder: 'Select an expense account',
        options: tab.postableExpenseAccounts.map((account) => ({
          value: account.id,
          label: `${account.code} - ${account.name}`,
        })),
      },
      { name: 'active', label: 'Status', type: 'select', options: ACTIVE_OPTIONS },
    ],
    [tab.postableExpenseAccounts],
  );

  return (
    <div className="space-y-layout">
      <AccountingTableSection
        title="Expense Categories"
        description="These categories drive the approval workflow and determine which expense account is debited when a request is posted."
        actions={
          tab.access.canCreate ? (
            <Button type="button" onClick={tab.openCreateForm}>
              <Plus aria-hidden="true" />
              New Category
            </Button>
          ) : null
        }
      >
        <AccountingClientTable
          label="Expense categories"
          tableId="expense-categories"
          columns={tab.columns}
          getRowId={getRowId}
          rows={tab.expenseCategories}
          loading={tab.isFetching && tab.expenseCategories.length === 0}
          refreshing={tab.isFetching && tab.expenseCategories.length > 0}
          searchPlaceholder="Search expense categories"
          emptyTitle="No expense categories yet"
        />
      </AccountingTableSection>

      <SetupFormDialog
        open={tab.isFormOpen}
        onClose={tab.closeForm}
        editing={editing}
        entityLabel="expense category"
        form={tab.form}
        title={editing ? 'Edit Expense Category' : 'New Expense Category'}
        description="Map each expense category to the ledger account that should receive its postings."
        fields={fields}
        saveLabel={editing ? 'Update Category' : 'Create Category'}
        saving={tab.isCreatingExpenseCategory || tab.isUpdatingExpenseCategory}
        saveDisabled={
          tab.isCreatingExpenseCategory ||
          tab.isUpdatingExpenseCategory ||
          (editing ? !tab.access.canUpdate : !tab.access.canCreate)
        }
        onValidate={tab.canSaveForm}
        onSave={() => void tab.handleSaveExpenseCategory()}
        deleteAction={
          editing && tab.access.canDelete
            ? {
                label: 'Delete Category',
                disabled: tab.isDeletingExpenseCategory,
                onClick: () => void tab.handleDeleteExpenseCategory(),
                confirmDescription: 'This cannot be undone.',
              }
            : null
        }
        history={
          tab.editingExpenseCategoryId ? (
            <AccountingSetupHistoryCard
              entityType="expense_category"
              entityId={tab.editingExpenseCategoryId}
              entityLabel="Expense Category"
            />
          ) : null
        }
      />
    </div>
  );
}

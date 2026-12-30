import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { FormFieldConfig } from '@/shared/forms';
import type { AuthUser } from '@/stores/auth-store';
import { AccountingClientTable, AccountingTableSection } from '../../accounting-table';
import { useAccountingSetupTaxProfilesTab } from '../hooks/use-accounting-setup-tax-profiles-tab';
import type { SetupAccess } from '../types/accounting-setup.types';
import { ACTIVE_OPTIONS, type TaxProfileFormValues } from '../utils/setup-form-values';
import { SetupFormDialog } from '../dialogs/setup-form-dialog';
import { AccountingSetupHistoryCard } from './accounting-setup-history-card';

const getRowId = (row: { id: string }) => row.id;

const FIELDS: FormFieldConfig<TaxProfileFormValues>[] = [
  {
    name: 'name',
    label: 'Name',
    type: 'text',
    placeholder: 'Ghana VAT Standard',
    required: true,
    span: 2,
  },
  { name: 'active', label: 'Status', type: 'select', options: ACTIVE_OPTIONS },
];

export function AccountingSetupTaxProfilesTab({
  companyId,
  access,
  user,
  onSelectProfile,
  onAfterDelete,
}: {
  companyId: string;
  access: SetupAccess;
  user: AuthUser;
  onSelectProfile?: (profileId: string) => void;
  onAfterDelete?: () => Promise<void>;
}) {
  const tab = useAccountingSetupTaxProfilesTab({
    companyId,
    access,
    user,
    onSelectProfile,
    onAfterDelete,
  });
  const editing = Boolean(tab.editingTaxProfileId);

  return (
    <div className="space-y-layout">
      <AccountingTableSection
        title="Tax Profiles"
        description="Profile names can be maintained here while the tax calculation engine remains unchanged."
        actions={
          tab.access.canCreate ? (
            <Button type="button" onClick={tab.openCreateForm}>
              <Plus aria-hidden="true" />
              New Tax Profile
            </Button>
          ) : null
        }
      >
        <AccountingClientTable
          label="Tax profiles"
          tableId="tax-profiles"
          columns={tab.columns}
          getRowId={getRowId}
          rows={tab.taxProfiles}
          loading={tab.isFetching && tab.taxProfiles.length === 0}
          refreshing={tab.isFetching && tab.taxProfiles.length > 0}
          searchPlaceholder="Search tax profiles"
          emptyTitle="No tax profiles yet"
        />
      </AccountingTableSection>

      <SetupFormDialog
        open={tab.isFormOpen}
        onClose={tab.closeForm}
        editing={editing}
        entityLabel="tax profile"
        form={tab.form}
        title={editing ? 'Edit Tax Profile' : 'New Tax Profile'}
        description="Maintain the tax profiles that the Ghana tax engine can reference for posting and filing review."
        fields={FIELDS}
        saveLabel={editing ? 'Update Tax Profile' : 'Create Tax Profile'}
        saving={tab.isCreatingTaxProfile || tab.isUpdatingTaxProfile}
        saveDisabled={
          tab.isCreatingTaxProfile ||
          tab.isUpdatingTaxProfile ||
          (editing ? !tab.access.canUpdate : !tab.access.canCreate)
        }
        onValidate={tab.canSaveForm}
        onSave={() => void tab.handleSaveTaxProfile()}
        deleteAction={
          editing && tab.access.canDelete
            ? {
                label: 'Delete Tax Profile',
                disabled: tab.isDeletingTaxProfile,
                onClick: () => void tab.handleDeleteTaxProfile(),
                confirmDescription:
                  'This only works when no components, journals, or payroll rows reference it. This cannot be undone.',
              }
            : null
        }
        history={
          tab.editingTaxProfileId ? (
            <AccountingSetupHistoryCard
              entityType="tax_profile"
              entityId={tab.editingTaxProfileId}
              entityLabel="Tax Profile"
            />
          ) : null
        }
      />
    </div>
  );
}

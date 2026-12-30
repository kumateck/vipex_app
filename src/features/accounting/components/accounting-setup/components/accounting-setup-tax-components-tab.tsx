import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMemo } from 'react';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import type { FormFieldConfig } from '@/shared/forms';
import type { AuthUser } from '@/stores/auth-store';
import { AccountingClientTable, AccountingTableSection } from '../../accounting-table';
import { useAccountingSetupTaxComponentsTab } from '../hooks/use-accounting-setup-tax-components-tab';
import type { SetupAccess } from '../types/accounting-setup.types';
import { ALL_TAX_PROFILES } from '../utils/accounting-setup-utils';
import { ACTIVE_OPTIONS, type TaxComponentFormValues } from '../utils/setup-form-values';
import { SetupFormDialog } from '../dialogs/setup-form-dialog';
import { AccountingSetupHistoryCard } from './accounting-setup-history-card';

const getRowId = (row: { id: string }) => row.id;

const RATE_FIELDS: FormFieldConfig<TaxComponentFormValues>[] = [
  { name: 'key', label: 'Key', type: 'text', placeholder: 'VAT', required: true },
  { name: 'numerator', label: 'Numerator', type: 'number', min: 0, step: 1 },
  { name: 'denominator', label: 'Denominator', type: 'number', min: 1, step: 1 },
  { name: 'sortOrder', label: 'Sort Order', type: 'number', min: 0, step: 1 },
  {
    name: 'inclusive',
    label: 'Charge Type',
    type: 'select',
    options: [
      { value: 'true', label: 'Inclusive' },
      { value: 'false', label: 'Exclusive' },
    ],
  },
  { name: 'startsAt', label: 'Starts At', type: 'date', placeholder: 'Select start date' },
  { name: 'endsAt', label: 'Ends At', type: 'date', placeholder: 'Select end date' },
  { name: 'active', label: 'Status', type: 'select', options: ACTIVE_OPTIONS },
];

export function AccountingSetupTaxComponentsTab({
  companyId,
  access,
  user,
  selectedTaxProfileId,
  setSelectedTaxProfileId,
}: {
  companyId: string;
  access: SetupAccess;
  user: AuthUser;
  selectedTaxProfileId: string;
  setSelectedTaxProfileId: (profileId: string) => void;
}) {
  const tab = useAccountingSetupTaxComponentsTab({
    companyId,
    access,
    user,
    selectedTaxProfileId,
    setSelectedTaxProfileId,
  });
  const editing = Boolean(tab.editingTaxComponentId);

  const fields = useMemo<FormFieldConfig<TaxComponentFormValues>[]>(
    () => [
      {
        name: 'profileId',
        label: 'Tax Profile',
        type: 'select',
        required: true,
        placeholder: 'Select tax profile',
        options: tab.taxProfiles.map((profile) => ({ value: profile.id, label: profile.name })),
      },
      ...RATE_FIELDS,
    ],
    [tab.taxProfiles],
  );

  return (
    <div className="space-y-layout">
      <AccountingTableSection
        title="Tax Components"
        description="Stored component rows for all profiles or the selected profile. These records support profile maintenance and payroll references while the current Ghana tax engine stays intact."
        actions={
          tab.access.canCreate ? (
            <Button type="button" onClick={tab.openCreateForm}>
              <Plus aria-hidden="true" />
              New Tax Component
            </Button>
          ) : null
        }
      >
        <div className="space-y-2 md:max-w-sm">
          <Label>Viewing Profile</Label>
          <Select value={tab.viewingTaxProfileId} onValueChange={tab.setViewingTaxProfileId}>
            <SelectTrigger>
              <SelectValue placeholder="Select tax profile to view components" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_TAX_PROFILES}>All profiles</SelectItem>
              {tab.taxProfiles.map((profile) => (
                <SelectItem key={profile.id} value={profile.id}>
                  {profile.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <AccountingClientTable
          label="Tax components"
          tableId="tax-components"
          columns={tab.columns}
          getRowId={getRowId}
          rows={tab.taxComponents}
          loading={tab.isFetching && tab.taxComponents.length === 0}
          refreshing={tab.isFetching && tab.taxComponents.length > 0}
          searchPlaceholder="Search tax components"
          emptyTitle="No tax components yet"
        />
      </AccountingTableSection>

      <SetupFormDialog
        open={tab.isFormOpen}
        onClose={tab.closeForm}
        editing={editing}
        entityLabel="tax component"
        form={tab.form}
        title={editing ? 'Edit Tax Component' : 'New Tax Component'}
        description="Maintain the stored tax component rows for a profile. This keeps profile metadata maintainable without changing the current Ghana tax calculation code path."
        fields={fields}
        saveLabel={editing ? 'Update Tax Component' : 'Create Tax Component'}
        saving={tab.isCreatingTaxComponent || tab.isUpdatingTaxComponent}
        saveDisabled={
          tab.isCreatingTaxComponent ||
          tab.isUpdatingTaxComponent ||
          (editing ? !tab.access.canUpdate : !tab.access.canCreate) ||
          !(tab.formProfileId || tab.effectiveTaxProfileId)
        }
        onValidate={tab.canSaveForm}
        onSave={() => void tab.handleSaveTaxComponent()}
        deleteAction={
          editing && tab.access.canDelete
            ? {
                label: 'Delete Tax Component',
                disabled: tab.isDeletingTaxComponent,
                onClick: () => void tab.handleDeleteTaxComponent(),
                confirmDescription: 'This cannot be undone.',
              }
            : null
        }
        history={
          tab.editingTaxComponentId ? (
            <AccountingSetupHistoryCard
              entityType="tax_component"
              entityId={tab.editingTaxComponentId}
              entityLabel="Tax Component"
            />
          ) : null
        }
      />
    </div>
  );
}

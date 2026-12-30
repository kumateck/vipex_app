import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { FormFieldConfig } from '@/shared/forms';
import type { AuthUser } from '@/stores/auth-store';
import { AccountingClientTable, AccountingTableSection } from '../../accounting-table';
import { useAccountingSetupPoliciesTab } from '../hooks/use-accounting-setup-policies-tab';
import type { SetupAccess } from '../types/accounting-setup.types';
import { FUNDING_SOURCE_OPTIONS, isManualJournalPolicyCode } from '../utils/accounting-setup-utils';
import { ACTIVE_OPTIONS, type PolicyFormValues } from '../utils/setup-form-values';
import { SetupFormDialog } from '../dialogs/setup-form-dialog';
import { AccountingSetupHistoryCard } from './accounting-setup-history-card';
import { PolicyCodeField } from './policy-code-field';

const getRowId = (row: { id: string }) => row.id;

const FIELDS: FormFieldConfig<PolicyFormValues>[] = [
  {
    name: 'name',
    label: 'Name',
    type: 'text',
    placeholder: 'Branch petty cash limit',
    required: true,
  },
  {
    name: 'amountLimitCedis',
    label: 'Amount Limit (GHS)',
    type: 'currency',
    min: 0,
    step: 0.01,
    placeholder: '0.00',
  },
  {
    name: 'appliesToFundingSource',
    label: 'Funding Scope',
    type: 'select',
    options: FUNDING_SOURCE_OPTIONS,
    visibleWhen: (values) => !isManualJournalPolicyCode(values.policyCode),
  },
  {
    name: 'autoAuthorizeBelowThreshold',
    label: 'Auto Authorize (Below Threshold)',
    type: 'select',
    options: [
      { value: 'true', label: 'Enabled' },
      { value: 'false', label: 'Disabled (queue all for approval)' },
    ],
    visibleWhen: (values) => isManualJournalPolicyCode(values.policyCode),
  },
  {
    name: 'requiresHeadOfficeApproval',
    label: 'Approval Level',
    type: 'select',
    options: [
      { value: 'false', label: 'Branch can approve' },
      { value: 'true', label: 'Head office approval required' },
    ],
  },
  { name: 'active', label: 'Status', type: 'select', options: ACTIVE_OPTIONS },
];

export function AccountingSetupPoliciesTab({
  companyId,
  access,
  user,
}: {
  companyId: string;
  access: SetupAccess;
  user: AuthUser;
}) {
  const tab = useAccountingSetupPoliciesTab({ companyId, access, user });
  const editing = Boolean(tab.editingApprovalPolicyId);

  return (
    <div className="space-y-layout">
      <AccountingTableSection
        title="Approval Policies"
        description="Policies here support petty cash, sales cash, and head-office approval decisions."
        actions={
          tab.access.canCreate ? (
            <Button type="button" onClick={tab.openCreateForm}>
              <Plus aria-hidden="true" />
              New Policy
            </Button>
          ) : null
        }
      >
        <AccountingClientTable
          label="Approval policies"
          tableId="approval-policies"
          columns={tab.columns}
          getRowId={getRowId}
          rows={tab.approvalPolicies}
          loading={tab.isFetching && tab.approvalPolicies.length === 0}
          refreshing={tab.isFetching && tab.approvalPolicies.length > 0}
          searchPlaceholder="Search approval policies"
          emptyTitle="No approval policies yet"
        />
      </AccountingTableSection>

      <SetupFormDialog
        open={tab.isFormOpen}
        onClose={tab.closeForm}
        editing={editing}
        entityLabel="approval policy"
        form={tab.form}
        title={editing ? 'Edit Approval Policy' : 'New Approval Policy'}
        description="Define spending thresholds and whether branch requests must move to head office approval."
        leading={
          <PolicyCodeField options={tab.policyCodeOptions} onCreate={tab.createPolicyCodeOption} />
        }
        fields={FIELDS}
        saveLabel={editing ? 'Update Policy' : 'Create Policy'}
        saving={tab.isCreatingApprovalPolicy || tab.isUpdatingApprovalPolicy}
        saveDisabled={
          tab.isCreatingApprovalPolicy ||
          tab.isUpdatingApprovalPolicy ||
          (editing ? !tab.access.canUpdate : !tab.access.canCreate)
        }
        onValidate={tab.canSaveForm}
        onSave={() => void tab.handleSaveApprovalPolicy()}
        deleteAction={
          editing && tab.access.canDelete
            ? {
                label: 'Delete Policy',
                disabled: tab.isDeletingApprovalPolicy,
                onClick: () => void tab.handleDeleteApprovalPolicy(),
                confirmDescription: 'This cannot be undone.',
              }
            : null
        }
        history={
          tab.editingApprovalPolicyId ? (
            <AccountingSetupHistoryCard
              entityType="accounting_approval_policy"
              entityId={tab.editingApprovalPolicyId}
              entityLabel="Approval Policy"
            />
          ) : null
        }
      />
    </div>
  );
}

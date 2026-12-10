import { InventoryFieldsFormPage } from '../../../shared';
import { useInventoryApprovalPolicyForm } from '../../hooks/use-inventory-admin-forms';
import { INVENTORY_APPROVAL_POLICY_FIELDS } from '../../utils/inventory-approval-policy-form';

const BACK = { to: '/inventory/approval-policies', label: 'Approval policies' };

/** New approval policy, built from the shared form builder. */
export function InventoryApprovalPolicyCreatePage() {
  const policy = useInventoryApprovalPolicyForm();
  return (
    <InventoryFieldsFormPage
      {...policy}
      fields={INVENTORY_APPROVAL_POLICY_FIELDS}
      title="New approval policy"
      back={BACK}
      sectionTitle="Policy"
      submitLabel="Save Policy"
    />
  );
}

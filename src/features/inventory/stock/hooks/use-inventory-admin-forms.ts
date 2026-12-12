import {
  useCreateInventoryApprovalPolicyMutation,
  useCreateInventoryTaskMutation,
  useGenerateReplenishmentProposalMutation,
  usePostInventoryCorrectionMutation,
} from '@/features/inventory/api';
import { useEntityForm } from '@/shared/forms';
import { useInventoryFormSubmit } from '../../shared';
import {
  DEFAULT_INVENTORY_APPROVAL_POLICY,
  INVENTORY_APPROVAL_POLICY_FIELD_NAMES,
  inventoryApprovalPolicyFormSchema,
  toInventoryApprovalPolicyInput,
} from '../utils/inventory-approval-policy-form';
import {
  EMPTY_INVENTORY_CORRECTION,
  INVENTORY_CORRECTION_FIELD_NAMES,
  inventoryCorrectionFormSchema,
  toInventoryCorrectionInput,
} from '../utils/inventory-correction-form';
import {
  DEFAULT_INVENTORY_TASK,
  INVENTORY_TASK_FIELD_NAMES,
  inventoryTaskFormSchema,
  toInventoryTaskInput,
} from '../utils/inventory-task-form';
import {
  DEFAULT_REPLENISHMENT_PROPOSAL,
  REPLENISHMENT_PROPOSAL_FIELD_NAMES,
  replenishmentProposalFormSchema,
  toReplenishmentProposalInput,
} from '../utils/replenishment-proposal-form';

const createdId = (result: unknown) => (result as { id: string }).id;

/** New inventory correction: posts it and returns to the audit journal (no success toast, as before). */
export function useInventoryCorrectionForm() {
  const form = useEntityForm({
    schema: inventoryCorrectionFormSchema,
    defaultValues: EMPTY_INVENTORY_CORRECTION,
  });
  const [postCorrection] = usePostInventoryCorrectionMutation();
  const submit = useInventoryFormSubmit(form, {
    fieldNames: INVENTORY_CORRECTION_FIELD_NAMES,
    save: (values) => postCorrection(toInventoryCorrectionInput(values)).unwrap(),
    redirectTo: '/inventory/audit/journal',
    replace: false,
  });
  return { form, ...submit };
}

/** New approval policy (always active), then back to the policies list. */
export function useInventoryApprovalPolicyForm() {
  const form = useEntityForm({
    schema: inventoryApprovalPolicyFormSchema,
    defaultValues: DEFAULT_INVENTORY_APPROVAL_POLICY,
  });
  const [createPolicy] = useCreateInventoryApprovalPolicyMutation();
  const submit = useInventoryFormSubmit(form, {
    fieldNames: INVENTORY_APPROVAL_POLICY_FIELD_NAMES,
    save: (values) => createPolicy(toInventoryApprovalPolicyInput(values)).unwrap(),
    redirectTo: '/inventory/approval-policies',
    replace: false,
  });
  return { form, ...submit };
}

/** New inventory task, then opens it. */
export function useInventoryTaskForm() {
  const form = useEntityForm({
    schema: inventoryTaskFormSchema,
    defaultValues: DEFAULT_INVENTORY_TASK,
  });
  const [createTask] = useCreateInventoryTaskMutation();
  const submit = useInventoryFormSubmit(form, {
    fieldNames: INVENTORY_TASK_FIELD_NAMES,
    save: (values) => createTask(toInventoryTaskInput(values)).unwrap(),
    redirectTo: (_values, result) => `/inventory/tasks/view/${createdId(result)}`,
    replace: false,
  });
  return { form, ...submit };
}

/** Generate a replenishment proposal, then open it. */
export function useReplenishmentProposalForm() {
  const form = useEntityForm({
    schema: replenishmentProposalFormSchema,
    defaultValues: DEFAULT_REPLENISHMENT_PROPOSAL,
  });
  const [createProposal] = useGenerateReplenishmentProposalMutation();
  const submit = useInventoryFormSubmit(form, {
    fieldNames: REPLENISHMENT_PROPOSAL_FIELD_NAMES,
    save: (values) => createProposal(toReplenishmentProposalInput(values)).unwrap(),
    redirectTo: (_values, result) => `/inventory/replenishment-proposals/view/${createdId(result)}`,
    replace: false,
  });
  return { form, ...submit };
}

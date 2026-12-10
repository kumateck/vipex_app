import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BranchType } from '@/db/schemas/enums';
import { normalizeOptionalFields } from '@/lib/optional-fields';
import {
  branchFormSchema,
  type BranchFormInput,
  type BranchFormValues,
} from '../schemas/branch-form.schema';
import type { Branch } from '../types/branch.types';

const EMPTY_BRANCH: BranchFormInput = {
  name: '',
  type: BranchType.AGENCY,
  telephone: '',
  address: '',
  email: '',
  usePickupQueue: false,
  requirePickupOtp: true,
  requireReceiverOtp: true,
  requireReceiverCashierSignature: false,
};

function toBranchInput(branch: Partial<Branch>): BranchFormInput {
  return {
    name: branch.name ?? '',
    type: (branch.type as BranchFormValues['type']) ?? BranchType.AGENCY,
    telephone: branch.telephone ?? '',
    address: branch.address ?? '',
    email: branch.email ?? '',
    usePickupQueue: branch.usePickupQueue ?? false,
    requirePickupOtp: branch.requirePickupOtp ?? true,
    requireReceiverOtp: branch.requireReceiverOtp ?? true,
    requireReceiverCashierSignature: branch.requireReceiverCashierSignature ?? false,
  };
}

/** Branch create/edit form state; validation and payload unchanged. */
export function useBranchForm(
  mode: 'create' | 'edit',
  initialData: Partial<Branch> | undefined,
  onSubmit: (data: BranchFormValues) => Promise<void>,
) {
  const form = useForm<BranchFormInput, unknown, BranchFormValues>({
    resolver: zodResolver(branchFormSchema),
    defaultValues: EMPTY_BRANCH,
    mode: 'onSubmit',
  });
  const { reset } = form;

  useEffect(() => {
    reset(mode === 'edit' && initialData ? toBranchInput(initialData) : EMPTY_BRANCH);
  }, [initialData, mode, reset]);

  const submit = form.handleSubmit(async (values) => {
    await onSubmit(normalizeOptionalFields(values, ['telephone', 'address', 'email'] as const));
  });

  return { form, submit };
}

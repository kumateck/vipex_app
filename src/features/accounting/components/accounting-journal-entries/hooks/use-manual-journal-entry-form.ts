import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { format } from 'date-fns';
import { useMemo } from 'react';
import { useFieldArray, useWatch } from 'react-hook-form';
import { useEntityForm } from '@/shared/forms';
import { toast } from 'sonner';
import { useListBranchOptionsQuery } from '@/features/branches/api/branches.api';
import { useListLocationOptionsQuery } from '@/features/locations/api/locations.api';
import { type AuthUser } from '@/stores/auth-store';
import {
  useGetManualJournalApprovalPolicyQuery,
  useListAccountsQuery,
  usePostManualJournalEntryMutation,
} from '../../../api';
import {
  createEmptyManualLine,
  manualEntryTotals,
  manualJournalEntrySchema,
  parseCedisToPesewas,
} from '../types/manual-journal-entry.types';

export function useManualJournalEntryForm({
  user,
  canCreate,
  canApprove,
}: {
  user: AuthUser;
  canCreate: boolean;
  canApprove: boolean;
}) {
  const companyId = user.company?.id ?? '';
  const form = useEntityForm({
    schema: manualJournalEntrySchema,
    defaultValues: {
      branchId: user.branch?.id ?? '',
      locationId: user.location?.id ?? '',
      entryDate: new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00`),
      memo: '',
      lines: [createEmptyManualLine(), createEmptyManualLine()],
    },
  });
  const lineArray = useFieldArray({ control: form.control, name: 'lines' });
  const branchId = useWatch({ control: form.control, name: 'branchId' });
  const watchedLines = useWatch({ control: form.control, name: 'lines' });

  const { data: branches = [] } = useListBranchOptionsQuery(companyId ? { companyId } : undefined, {
    skip: !companyId,
  });
  const { data: locations = [] } = useListLocationOptionsQuery(
    companyId && branchId ? { companyId, branchId } : undefined,
    { skip: !companyId || !branchId },
  );
  const { data: accounts = [] } = useListAccountsQuery(
    { companyId, active: true },
    { skip: !companyId },
  );
  const { data: policy } = useGetManualJournalApprovalPolicyQuery(
    { companyId },
    { skip: !companyId },
  );
  const [postManualJournalEntry, { isLoading }] = usePostManualJournalEntryMutation();

  const postableAccounts = useMemo(
    () => accounts.filter((account) => account.isPostable),
    [accounts],
  );

  const totals = useMemo(() => manualEntryTotals(watchedLines ?? []), [watchedLines]);

  const canSubmit = canCreate || canApprove;

  function removeLine(index: number) {
    lineArray.remove(index);
  }

  function addLine() {
    lineArray.append(createEmptyManualLine());
  }

  function resetForm() {
    form.reset({
      ...form.getValues(),
      memo: '',
      lines: [createEmptyManualLine(), createEmptyManualLine()],
    });
  }

  async function handleSubmit() {
    if (!canSubmit) {
      toast.error('You do not have permission to submit manual journal entries');
      return;
    }

    if (!companyId) {
      toast.error('Authenticated company is required');
      return;
    }

    const { locationId, memo, entryDate, lines } = form.getValues();
    const normalizedLines = lines
      .map((line) => {
        const amountPsw = parseCedisToPesewas(line.amountCedis) ?? 0;

        return {
          accountId: line.accountId,
          debitPsw: line.entryType === 'debit' ? amountPsw : 0,
          creditPsw: line.entryType === 'credit' ? amountPsw : 0,
          description: line.description.trim() || null,
        };
      })
      .filter((line) => line.accountId && (line.debitPsw > 0 || line.creditPsw > 0));

    if (normalizedLines.length < 2) {
      toast.error('Add at least two valid journal lines');
      return;
    }

    if (!totals.balanced) {
      toast.error('Entry is not balanced');
      return;
    }

    try {
      const result = await postManualJournalEntry({
        companyId,
        branchId: branchId || null,
        locationId: locationId || null,
        memo: memo.trim() || null,
        entryDate: entryDate ? format(entryDate, 'yyyy-MM-dd') : '',
        lines: normalizedLines,
      }).unwrap();

      toast.success(
        result.approvalMode === 'pending_approval'
          ? `Entry queued for approval (${result.manualEntryId})`
          : `Entry auto-authorized and posted (${result.entryId}). View in Reports > Journal Listing.`,
      );
      resetForm();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to post manual journal entry');
    }
  }

  return {
    branches,
    canSubmit,
    form,
    handleSubmit,
    isLoading,
    lineFields: lineArray.fields,
    locations,
    policy,
    postableAccounts,
    totals,
    addLine,
    removeLine,
    resetForm,
  };
}

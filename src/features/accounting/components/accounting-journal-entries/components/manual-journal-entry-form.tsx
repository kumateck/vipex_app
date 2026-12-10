import { useMemo } from 'react';
import { FormProvider } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { FormFields, type FormFieldConfig } from '@/shared/forms';
import { FormActionBar, FormSection, PageHeader, PageShell } from '@/shared/layout';
import { formatMoney } from '../../accounting-shared';
import { useManualJournalEntryForm } from '../hooks/use-manual-journal-entry-form';
import type { ManualJournalEntryValues } from '../types/manual-journal-entry.types';
import { ManualJournalLine } from './manual-journal-line';
import { ManualJournalPolicyNote } from './manual-journal-policy-note';

export function ManualJournalEntryForm(props: {
  canApprove: boolean;
  canCreate: boolean;
  user: Parameters<typeof useManualJournalEntryForm>[0]['user'];
}) {
  const entry = useManualJournalEntryForm({
    user: props.user,
    canCreate: props.canCreate,
    canApprove: props.canApprove,
  });

  const headerFields = useMemo<FormFieldConfig<ManualJournalEntryValues>[]>(
    () => [
      {
        name: 'branchId',
        label: 'Branch',
        type: 'select',
        placeholder: 'Select branch',
        options: entry.branches.map((branch) => ({ value: branch.id, label: branch.name })),
      },
      {
        name: 'locationId',
        label: 'Location',
        type: 'select',
        placeholder: 'Select location',
        options: entry.locations.map((location) => ({ value: location.id, label: location.name })),
      },
      { name: 'entryDate', label: 'Entry Date', type: 'date', placeholder: 'Select entry date' },
      {
        name: 'memo',
        label: 'Memo',
        type: 'textarea',
        placeholder: 'Manual correction for branch settlement...',
        span: 'full',
      },
    ],
    [entry.branches, entry.locations],
  );

  const accountOptions = useMemo(
    () =>
      entry.postableAccounts.map((account) => ({
        value: account.id,
        label: `${account.code} - ${account.name}`,
      })),
    [entry.postableAccounts],
  );

  const totalsNote = `Debit: ${formatMoney(entry.totals.debitPsw)} | Credit: ${formatMoney(
    entry.totals.creditPsw,
  )} | ${entry.totals.balanced ? 'Balanced' : 'Unbalanced'}`;

  return (
    <PageShell width="wide" className="pb-0">
      <PageHeader
        title="Manual Journal Entries"
        description="Entries below threshold auto-authorize. Entries above threshold require an approver."
      />
      <FormProvider {...entry.form}>
        <form
          noValidate
          className="space-y-layout"
          onSubmit={(event) => {
            event.preventDefault();
            void entry.handleSubmit();
          }}
        >
          <FormSection title="Entry" columns={1}>
            <FormFields fields={headerFields} columns={3} disabled={entry.isLoading} />
          </FormSection>

          <FormSection
            title="Lines"
            description="Debits and credits must balance before the entry can be posted."
            columns={1}
            actions={
              <Button type="button" variant="outline" size="sm" onClick={entry.addLine}>
                Add Line
              </Button>
            }
          >
            {entry.lineFields.map((field, index) => (
              <ManualJournalLine
                key={field.id}
                index={index}
                accountOptions={accountOptions}
                canRemove={entry.lineFields.length > 2}
                disabled={entry.isLoading}
                onRemove={entry.removeLine}
              />
            ))}
          </FormSection>

          <FormSection title="Approval policy" columns={1}>
            <ManualJournalPolicyNote policy={entry.policy} canApprove={props.canApprove} />
          </FormSection>

          <FormActionBar note={totalsNote}>
            <Button
              type="button"
              variant="outline"
              onClick={entry.resetForm}
              disabled={entry.isLoading}
            >
              Reset
            </Button>
            <Button type="submit" disabled={entry.isLoading || !entry.totals.balanced}>
              {entry.isLoading ? <Spinner aria-hidden="true" /> : null}
              {entry.isLoading ? 'Posting...' : 'Post Entry'}
            </Button>
          </FormActionBar>
        </form>
      </FormProvider>
    </PageShell>
  );
}

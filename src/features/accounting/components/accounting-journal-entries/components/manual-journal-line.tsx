import { memo, useMemo } from 'react';
import { Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormFields, type FormFieldConfig } from '@/shared/forms';
import type { ManualJournalEntryValues } from '../types/manual-journal-entry.types';

const TYPE_OPTIONS = [
  { value: 'debit', label: 'Debit' },
  { value: 'credit', label: 'Credit' },
];

/** One journal line: account, debit or credit, amount and description. */
export const ManualJournalLine = memo(function ManualJournalLine({
  index,
  accountOptions,
  canRemove,
  disabled,
  onRemove,
}: {
  index: number;
  accountOptions: { value: string; label: string }[];
  canRemove: boolean;
  disabled: boolean;
  onRemove: (index: number) => void;
}) {
  const fields = useMemo<FormFieldConfig<ManualJournalEntryValues>[]>(
    () => [
      {
        name: `lines.${index}.accountId`,
        label: 'Account',
        type: 'select',
        placeholder: 'Select account',
        options: accountOptions,
        span: 2,
      },
      {
        name: `lines.${index}.entryType`,
        label: 'Type',
        type: 'select',
        placeholder: 'Select type',
        options: TYPE_OPTIONS,
      },
      { name: `lines.${index}.amountCedis`, label: 'Amount (GH₵)', type: 'currency', min: 0 },
      { name: `lines.${index}.description`, label: 'Description', type: 'text', span: 2 },
    ],
    [accountOptions, index],
  );

  return (
    <div className="flex items-start gap-2 rounded-md border p-3">
      <FormFields fields={fields} columns={3} disabled={disabled} className="flex-1" />
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={`Remove line ${index + 1}`}
        onClick={() => onRemove(index)}
        disabled={!canRemove || disabled}
        className="mt-6"
      >
        <Minus aria-hidden="true" />
      </Button>
    </div>
  );
});

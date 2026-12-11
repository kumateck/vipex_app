import { useMemo, type ReactNode } from 'react';
import { FormFields, type FormFieldConfig, type SelectOption } from '@/shared/forms';
import {
  receiptModeFields,
  receiptNotesField,
  type ReceiptAcknowledgementFormValues,
} from '../../utils/receipt-acknowledgement-form';
import { ReceiptVarianceInput } from './receipt-variance-input';

type Field = FormFieldConfig<ReceiptAcknowledgementFormValues>;

function varianceField(
  name: 'damagedQuantity' | 'missingQuantity',
  label: string,
  unitOptions: SelectOption[],
): Field {
  return {
    type: 'custom',
    name,
    label,
    render: (props) => (
      <ReceiptVarianceInput
        {...props}
        unitName={`${name}UnitOfMeasure`}
        unitOptions={unitOptions}
      />
    ),
  };
}

interface ReceiptAcknowledgementFieldsProps {
  unitOptions: SelectOption[];
  /** The received / damaged / missing summary, shown between the mode and the variances. */
  summary: ReactNode;
  notesLabel: string;
  notesPlaceholder: string;
  disabled: boolean;
}

/** Shared body of the transfer receive and request line acknowledge forms. */
export function ReceiptAcknowledgementFields({
  unitOptions,
  summary,
  notesLabel,
  notesPlaceholder,
  disabled,
}: ReceiptAcknowledgementFieldsProps) {
  const modeFields = useMemo(() => receiptModeFields(unitOptions), [unitOptions]);
  const varianceFields = useMemo(
    () => [
      varianceField('damagedQuantity', 'Damaged quantity (optional)', unitOptions),
      varianceField('missingQuantity', 'Missing quantity (optional)', unitOptions),
    ],
    [unitOptions],
  );
  const notesFields = useMemo(
    () => [receiptNotesField(notesLabel, notesPlaceholder)],
    [notesLabel, notesPlaceholder],
  );
  return (
    <>
      <FormFields fields={modeFields} columns={2} disabled={disabled} />
      {summary}
      <FormFields fields={varianceFields} columns={2} disabled={disabled} />
      <FormFields fields={notesFields} columns={1} disabled={disabled} />
    </>
  );
}

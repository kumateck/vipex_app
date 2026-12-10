import { z } from 'zod';
import type { FormFieldConfig, SelectOption } from '@/shared/forms';

/** Blank counts as 0, as before (`Number('')`); anything else must be a non-negative number. */
const amount = (message: string) =>
  z.string().refine((value) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0;
  }, message);

const branch = z.string().min(1, 'Select a branch');

export const sessionFormSchema = z.object({
  branchId: branch,
  confirmationDate: z
    .date({ error: 'Select confirmation date and time' })
    .optional()
    .refine(Boolean, 'Select confirmation date and time'),
  expectedCashCedis: amount('Expected cash must be a valid non-negative number'),
  countedCashCedis: amount('Counted cash must be a valid non-negative number'),
  notes: z.string(),
});
export type SessionFormValues = z.input<typeof sessionFormSchema>;

export const EMPTY_SESSION: SessionFormValues = {
  branchId: '',
  confirmationDate: undefined,
  expectedCashCedis: '',
  countedCashCedis: '',
  notes: '',
};

export function sessionFields(branches: SelectOption[]): FormFieldConfig<SessionFormValues>[] {
  return [
    {
      type: 'select',
      name: 'branchId',
      label: 'Branch',
      options: branches,
      placeholder: 'Select branch',
      required: true,
      searchable: true,
    },
    {
      type: 'datetime',
      name: 'confirmationDate',
      label: 'Confirmation date',
      placeholder: 'Select confirmation date and time',
      required: true,
    },
    {
      type: 'currency',
      name: 'expectedCashCedis',
      label: 'Expected cash',
      description: 'In cedis.',
    },
    { type: 'currency', name: 'countedCashCedis', label: 'Counted cash', description: 'In cedis.' },
    { type: 'textarea', name: 'notes', label: 'Notes', rows: 4 },
  ];
}

/** Same body as before: cedis as numbers, blank notes as null. */
export function toSessionPayload(values: SessionFormValues) {
  return {
    branchId: values.branchId,
    confirmationDate: (values.confirmationDate as Date).toISOString(),
    expectedCashCedis: Number(values.expectedCashCedis),
    countedCashCedis: Number(values.countedCashCedis),
    notes: values.notes.trim() || null,
  };
}

export const settlementFormSchema = z.object({
  branchId: branch,
  settlementDate: z
    .date({ error: 'Select settlement date' })
    .optional()
    .refine(Boolean, 'Select settlement date'),
  settlementNo: z.string(),
  bankReference: z.string(),
  expectedAmountPsw: amount('Expected amount must be a valid non-negative PSW value'),
  bankedAmountPsw: amount('Banked amount must be a valid non-negative PSW value'),
  notes: z.string(),
});
export type SettlementFormValues = z.input<typeof settlementFormSchema>;

export const EMPTY_SETTLEMENT: SettlementFormValues = {
  branchId: '',
  settlementDate: undefined,
  settlementNo: '',
  bankReference: '',
  expectedAmountPsw: '',
  bankedAmountPsw: '',
  notes: '',
};

export function settlementFields(
  branches: SelectOption[],
): FormFieldConfig<SettlementFormValues>[] {
  return [
    {
      type: 'select',
      name: 'branchId',
      label: 'Branch',
      options: branches,
      placeholder: 'Select branch',
      required: true,
      searchable: true,
    },
    {
      type: 'datetime',
      name: 'settlementDate',
      label: 'Settlement date',
      placeholder: 'Select settlement date and time',
      required: true,
    },
    {
      type: 'text',
      name: 'settlementNo',
      label: 'Settlement number',
      description: 'Optional; generated when left blank.',
    },
    { type: 'text', name: 'bankReference', label: 'Bank reference' },
    {
      type: 'text',
      name: 'expectedAmountPsw',
      label: 'Expected amount (pesewas)',
      inputMode: 'numeric',
      description: 'In pesewas: GH₵ 1.00 is 100.',
    },
    {
      type: 'text',
      name: 'bankedAmountPsw',
      label: 'Banked amount (pesewas)',
      inputMode: 'numeric',
      description: 'In pesewas: GH₵ 1.00 is 100.',
    },
    { type: 'textarea', name: 'notes', label: 'Notes', rows: 4 },
  ];
}

/** Same body as before: pesewas as numbers, blank optional text as null. */
export function toSettlementPayload(values: SettlementFormValues) {
  return {
    branchId: values.branchId,
    settlementDate: (values.settlementDate as Date).toISOString(),
    settlementNo: values.settlementNo.trim() || null,
    bankReference: values.bankReference.trim() || null,
    expectedAmountPsw: Number(values.expectedAmountPsw),
    bankedAmountPsw: Number(values.bankedAmountPsw),
    notes: values.notes.trim() || null,
  };
}

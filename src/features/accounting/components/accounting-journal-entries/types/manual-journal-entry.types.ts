import { z } from 'zod';

export type ManualLineForm = {
  accountId: string;
  entryType: 'debit' | 'credit';
  amountCedis: string;
  description: string;
};

export function createEmptyManualLine(): ManualLineForm {
  return { accountId: '', entryType: 'debit', amountCedis: '', description: '' };
}

export function parseCedisToPesewas(value: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return Math.round(amount * 100);
}

/**
 * Form values. Lines are checked on submit with the same rules and messages as before (at least
 * two valid lines, balanced), so the schema only describes the shape.
 */
export const manualJournalEntrySchema = z.object({
  branchId: z.string(),
  locationId: z.string(),
  entryDate: z.date().optional(),
  memo: z.string(),
  lines: z.array(
    z.object({
      accountId: z.string(),
      entryType: z.enum(['debit', 'credit']),
      amountCedis: z.string(),
      description: z.string(),
    }),
  ),
});

export type ManualJournalEntryValues = z.infer<typeof manualJournalEntrySchema>;

export function manualEntryTotals(lines: readonly ManualLineForm[]) {
  let debitPsw = 0;
  let creditPsw = 0;
  for (const line of lines) {
    const amount = Number(parseCedisToPesewas(line.amountCedis) ?? 0);
    if (line.entryType === 'debit') debitPsw += amount;
    if (line.entryType === 'credit') creditPsw += amount;
  }
  return { debitPsw, creditPsw, balanced: debitPsw === creditPsw && debitPsw > 0 };
}

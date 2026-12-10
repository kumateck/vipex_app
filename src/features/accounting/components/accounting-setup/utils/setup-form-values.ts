import { z } from 'zod';
import type {
  AccountMutationInput,
  CompanyBankAccountMutationInput,
  ExpenseCategoryMutationInput,
  TaxComponentMutationInput,
  TaxProfileMutationInput,
} from '../../../api';
import { NO_PARENT, parseDateInputValue, toDateInputValue } from './accounting-setup-utils';

/**
 * Form values for the setup tabs. Selects store strings, so yes/no choices are kept as
 * `'true'` / `'false'` and converted back to the mutation input shape before saving. Required
 * fields are still checked on save with the same messages as before.
 */
const text = z.string();
const flag = z.enum(['true', 'false']);
const toFlag = (value: boolean | null | undefined) => (value ? 'true' : 'false');
const fromFlag = (value: string) => value === 'true';

export const ACTIVE_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

export const accountFormSchema = z.object({
  code: text,
  name: text,
  label: text,
  accountClass: text,
  parentAccountId: text,
  isPostable: flag,
  active: flag,
  syncLinkedCategory: z.boolean(),
});
export type AccountFormValues = z.infer<typeof accountFormSchema>;

export function toAccountValues(input: AccountMutationInput): AccountFormValues {
  return {
    code: input.code,
    name: input.name,
    label: input.label ?? '',
    accountClass: String(input.accountClass),
    parentAccountId: input.parentAccountId ?? NO_PARENT,
    isPostable: toFlag(input.isPostable),
    active: toFlag(input.active),
    syncLinkedCategory: Boolean(input.syncLinkedCategory),
  };
}

export function fromAccountValues(values: AccountFormValues, companyId: string) {
  return {
    companyId,
    code: values.code,
    name: values.name,
    label: values.label,
    accountClass: Number(values.accountClass),
    parentAccountId: values.parentAccountId === NO_PARENT ? null : values.parentAccountId,
    isPostable: fromFlag(values.isPostable),
    active: fromFlag(values.active),
    syncLinkedCategory: values.syncLinkedCategory,
  } satisfies AccountMutationInput;
}

export const categoryFormSchema = z.object({
  code: text,
  name: text,
  accountId: text,
  active: flag,
});
export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export function toCategoryValues(input: ExpenseCategoryMutationInput): CategoryFormValues {
  return {
    code: input.code,
    name: input.name,
    accountId: input.accountId,
    active: toFlag(input.active),
  };
}

export function fromCategoryValues(values: CategoryFormValues, companyId: string) {
  return { companyId, ...values, active: fromFlag(values.active) };
}

export const policyFormSchema = z.object({
  policyCode: text,
  name: text,
  amountLimitCedis: text,
  autoAuthorizeBelowThreshold: flag,
  requiresHeadOfficeApproval: flag,
  appliesToFundingSource: text,
  active: flag,
});
export type PolicyFormValues = z.infer<typeof policyFormSchema>;

interface PolicyForm {
  policyCode: string;
  name: string;
  amountLimitCedis: string;
  autoAuthorizeBelowThreshold: boolean;
  requiresHeadOfficeApproval: boolean;
  appliesToFundingSource: string;
  active: boolean;
}

export function toPolicyValues(input: PolicyForm): PolicyFormValues {
  return {
    policyCode: input.policyCode,
    name: input.name,
    amountLimitCedis: input.amountLimitCedis,
    autoAuthorizeBelowThreshold: toFlag(input.autoAuthorizeBelowThreshold),
    requiresHeadOfficeApproval: toFlag(input.requiresHeadOfficeApproval),
    appliesToFundingSource: input.appliesToFundingSource,
    active: toFlag(input.active),
  };
}

export function fromPolicyValues(values: PolicyFormValues, companyId: string) {
  return {
    companyId,
    policyCode: values.policyCode,
    name: values.name,
    amountLimitCedis: values.amountLimitCedis,
    autoAuthorizeBelowThreshold: fromFlag(values.autoAuthorizeBelowThreshold),
    requiresHeadOfficeApproval: fromFlag(values.requiresHeadOfficeApproval),
    appliesToFundingSource: values.appliesToFundingSource,
    active: fromFlag(values.active),
  };
}

export const bankAccountFormSchema = z.object({
  accountId: text,
  name: text,
  bankName: text,
  branchName: text,
  accountNumberMasked: text,
  active: flag,
});
export type BankAccountFormValues = z.infer<typeof bankAccountFormSchema>;

export function toBankAccountValues(input: CompanyBankAccountMutationInput): BankAccountFormValues {
  return {
    accountId: input.accountId,
    name: input.name,
    bankName: input.bankName ?? '',
    branchName: input.branchName ?? '',
    accountNumberMasked: input.accountNumberMasked ?? '',
    active: toFlag(input.active),
  };
}

export function fromBankAccountValues(values: BankAccountFormValues, companyId: string) {
  return { companyId, ...values, active: fromFlag(values.active) };
}

export const taxProfileFormSchema = z.object({ name: text, active: flag });
export type TaxProfileFormValues = z.infer<typeof taxProfileFormSchema>;

export function toTaxProfileValues(input: TaxProfileMutationInput): TaxProfileFormValues {
  return { name: input.name, active: toFlag(input.active) };
}

export function fromTaxProfileValues(values: TaxProfileFormValues, companyId: string) {
  return { companyId, name: values.name, active: fromFlag(values.active) };
}

export const taxComponentFormSchema = z.object({
  profileId: text,
  key: text,
  numerator: z.number().nullable(),
  denominator: z.number().nullable(),
  sortOrder: z.number().nullable(),
  inclusive: flag,
  startsAt: z.date().optional(),
  endsAt: z.date().optional(),
  active: flag,
});
export type TaxComponentFormValues = z.infer<typeof taxComponentFormSchema>;

export function toTaxComponentValues(input: TaxComponentMutationInput): TaxComponentFormValues {
  return {
    profileId: input.profileId,
    key: input.key,
    numerator: input.numerator,
    denominator: input.denominator,
    sortOrder: input.sortOrder ?? 0,
    inclusive: toFlag(input.inclusive),
    startsAt: parseDateInputValue(input.startsAt),
    endsAt: parseDateInputValue(input.endsAt),
    active: toFlag(input.active),
  };
}

/** Empty number inputs became 0 before (`Number('')`), so `null` maps to 0 here too. */
export function fromTaxComponentValues(values: TaxComponentFormValues, companyId: string) {
  return {
    companyId,
    profileId: values.profileId,
    key: values.key,
    numerator: Number(values.numerator ?? 0),
    denominator: Number(values.denominator ?? 0),
    sortOrder: Number(values.sortOrder ?? 0),
    inclusive: fromFlag(values.inclusive),
    startsAt: toDateInputValue(values.startsAt),
    endsAt: values.endsAt ? toDateInputValue(values.endsAt) : null,
    active: fromFlag(values.active),
  } satisfies TaxComponentMutationInput;
}

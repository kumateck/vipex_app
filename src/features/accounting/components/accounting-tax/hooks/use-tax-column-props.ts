import type { TaxJournalItemRow } from '../../../api';

/** Lookups and actions the tax tables' columns need. */
export type TaxColumnProps = {
  branchNameById: Map<string, string>;
  closeTaxFilingPeriod: (args: { id: string }) => { unwrap: () => Promise<unknown> };
  isMutating: boolean;
  markTaxFilingPeriodUnderReview: (args: { id: string }) => { unwrap: () => Promise<unknown> };
  markTaxItemFiled: (args: {
    id: string;
    filingPeriodId: string | null;
    actedByUserId: string;
  }) => { unwrap: () => Promise<unknown> };
  markTaxItemReady: (args: { id: string; filingPeriodId: string; actedByUserId: string }) => {
    unwrap: () => Promise<unknown>;
  };
  periodNameById: Map<string, string>;
  selectedPeriodId: string;
  setExcludingRow: (row: TaxJournalItemRow) => void;
  submitTaxFilingPeriod: (args: { id: string }) => { unwrap: () => Promise<unknown> };
  runPeriodAction: (
    action: () => Promise<unknown>,
    successMessage: string,
    failureMessage: string,
  ) => Promise<void>;
  runTaxAction: (
    action: () => Promise<unknown>,
    successMessage: string,
    failureMessage: string,
  ) => Promise<void>;
  userId: string;
};

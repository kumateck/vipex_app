export interface DailyCashConfirmationReportRow {
  id: string;
  branchId: string;
  branchName?: string | null;
  locationId?: string | null;
  locationName?: string | null;
  cashierUserId?: string | null;
  cashierName?: string | null;
  accountantUserId?: string | null;
  accountantName?: string | null;
  confirmationDate: string;
  expectedCashPsw: number;
  countedCashPsw: number;
  shortagePsw: number;
  overagePsw: number;
  status: number;
  notes?: string | null;
  confirmedAt?: string | null;
  postedAt?: string | null;
  createdAt: string;
}

export interface DailyCashConfirmationReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    confirmations: number;
    expectedCashPsw: number;
    countedCashPsw: number;
    shortagePsw: number;
    overagePsw: number;
    confirmed: number;
    posted: number;
  };
  rows: DailyCashConfirmationReportRow[];
}

export interface ExpenseByCategoryReportSummaryRow {
  expenseCategoryId: string;
  expenseCategoryCode: string;
  expenseCategoryName: string;
  accountName?: string | null;
  requests: number;
  totalAmountPsw: number;
  recordedPsw: number;
  submittedPsw: number;
  approvedPsw: number;
  paidPsw: number;
  postedPsw: number;
}

export interface ExpenseByCategoryReportDetailRow {
  id: string;
  branchId: string;
  branchName?: string | null;
  locationId?: string | null;
  locationName?: string | null;
  expenseCategoryId: string;
  expenseCategoryCode: string;
  expenseCategoryName: string;
  amountPsw: number;
  fundingSource: number;
  status: number;
  purpose: string;
  referenceNo?: string | null;
  requestedByUserId: string;
  requestedByName?: string | null;
  approvedByUserId?: string | null;
  approvedByName?: string | null;
  paidByUserId?: string | null;
  paidByName?: string | null;
  paidAt?: string | null;
  postedAt?: string | null;
  createdAt: string;
}

export interface ExpenseByCategoryReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    categories: number;
    requests: number;
    totalAmountPsw: number;
    approvedPsw: number;
    paidPsw: number;
    postedPsw: number;
  };
  summaryRows: ExpenseByCategoryReportSummaryRow[];
  detailRows: ExpenseByCategoryReportDetailRow[];
}

export interface PayrollJournalReconciliationAccountSummaryRow {
  accountCode: string;
  accountName: string;
  debitPsw: number;
  creditPsw: number;
}

export interface PayrollJournalReconciliationLineRow {
  lineId: string;
  entryId: string;
  batchId: string;
  entryDate: string;
  memo?: string | null;
  accountId: string;
  accountCode: string;
  accountName: string;
  branchId?: string | null;
  branchName?: string | null;
  debitPsw: number;
  creditPsw: number;
  description?: string | null;
  metadata: unknown;
}

export interface PayrollJournalReconciliationReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  payrollCycle: {
    id: string;
    name: string;
    payrollGroupName?: string | null;
    periodStart?: string | null;
    periodEnd?: string | null;
    paymentDate?: string | null;
    status: number;
    currencyCode: string;
  };
  payrollRun: {
    id: string;
    status: number;
    approvedBy?: string | null;
    approvedAt?: string | null;
    journalBatchId?: string | null;
  };
  journalBatch: {
    id: string;
    sourceType: number;
    sourceId?: string | null;
    batchDate: string;
    description?: string | null;
    postedAt?: string | null;
    postedBy?: string | null;
    postedByName?: string | null;
  } | null;
  totals: {
    payrollEmployees: number;
    payrollGrossPayPsw: number;
    payrollDeductionsPsw: number;
    payrollNetPayPsw: number;
    journalLines: number;
    journalDebitPsw: number;
    journalCreditPsw: number;
    grossVsJournalDebitDifferencePsw: number;
    journalBalanced: boolean;
    matchedToGrossPay: boolean;
  };
  accountSummary: PayrollJournalReconciliationAccountSummaryRow[];
  journalLines: PayrollJournalReconciliationLineRow[];
}

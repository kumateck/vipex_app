export interface BranchProfitabilityReportRow {
  branchId: string;
  branchName: string;
  incomePsw: number;
  expensePsw: number;
  netProfitPsw: number;
  lineCount: number;
}

export interface BranchProfitabilityReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    branches: number;
    incomePsw: number;
    expensePsw: number;
    netProfitPsw: number;
  };
  rows: BranchProfitabilityReportRow[];
}

export interface CreditExposureReportRow {
  customerId: string;
  customerName: string;
  telephone?: string | null;
  creditLimitPsw: number;
  outstandingPsw: number;
  oldestChargeAt?: string | null;
  bucketCurrentPsw: number;
  bucket1To30Psw: number;
  bucket31To60Psw: number;
  bucket61To90Psw: number;
  bucket91PlusPsw: number;
}

export interface CreditExposureReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    customers: number;
    outstandingPsw: number;
    creditLimitPsw: number;
    currentPsw: number;
    bucket1To30Psw: number;
    bucket31To60Psw: number;
    bucket61To90Psw: number;
    bucket91PlusPsw: number;
  };
  rows: CreditExposureReportRow[];
}

export interface CustomerCreditAgingDetailReportRow {
  customerId: string;
  customerName: string;
  telephone?: string | null;
  chargeTransactionId: string;
  chargeCreatedAt: string;
  sourceType: number;
  sourceLabel: string;
  referenceId?: string | null;
  notes?: string | null;
  chargeAmountPsw: number;
  allocatedAmountPsw: number;
  outstandingAmountPsw: number;
  ageDays: number;
  agingBucket: 'current' | '1-30' | '31-60' | '61-90' | '91+';
}

export interface CustomerCreditAgingDetailReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    items: number;
    customers: number;
    chargeAmountPsw: number;
    allocatedAmountPsw: number;
    outstandingAmountPsw: number;
  };
  rows: CustomerCreditAgingDetailReportRow[];
}

export interface ToBePaidOutstandingReportRow {
  parcelId: string;
  bookingCode: string;
  trackingCode: string;
  createdAt: string;
  status: number;
  sourceBranchId: string;
  sourceBranchName?: string | null;
  destinationBranchId: string;
  destinationBranchName?: string | null;
  senderName?: string | null;
  receiverName?: string | null;
  plannedToBePaidPsw: number;
  paidPrincipalPsw: number;
  outstandingPsw: number;
}

export interface ToBePaidOutstandingReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    parcels: number;
    plannedToBePaidPsw: number;
    paidPrincipalPsw: number;
    outstandingPsw: number;
  };
  rows: ToBePaidOutstandingReportRow[];
}

export interface ToBePaidCollectionsReconciliationReportRow {
  parcelId: string;
  bookingCode: string;
  trackingCode: string;
  createdAt: string;
  status: number;
  sourceBranchId: string;
  sourceBranchName?: string | null;
  destinationBranchId: string;
  destinationBranchName?: string | null;
  senderName?: string | null;
  receiverName?: string | null;
  plannedToBePaidPsw: number;
  collectedPrincipalPsw: number;
  creditedPrincipalPsw: number;
  recognizedPrincipalPsw: number;
  outstandingPsw: number;
  variancePsw: number;
}

export interface ToBePaidCollectionsReconciliationReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    parcels: number;
    plannedToBePaidPsw: number;
    collectedPrincipalPsw: number;
    creditedPrincipalPsw: number;
    recognizedPrincipalPsw: number;
    outstandingPsw: number;
    variancePsw: number;
  };
  rows: ToBePaidCollectionsReconciliationReportRow[];
}

export interface StorageWaiverFinancialReportRow {
  waiverId: string;
  parcelId: string;
  bookingCode: string;
  trackingCode: string;
  destinationBranchId: string;
  destinationBranchName?: string | null;
  waivedAmountPsw: number;
  reason: string;
  waivedByUserId: string;
  waivedByName?: string | null;
  waivedAt: string;
  accountingJournalEntryId?: string | null;
  accountingPostedAt?: string | null;
}

export interface StorageWaiverFinancialReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    waivers: number;
    waivedAmountPsw: number;
    postedCount: number;
  };
  rows: StorageWaiverFinancialReportRow[];
}

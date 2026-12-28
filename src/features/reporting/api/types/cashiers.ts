export interface ShiftRevenueReportRow {
  id: string;
  cashierId: string;
  cashierName: string;
  branchId: string;
  branchName: string;
  shiftTypeId?: string | null;
  shiftTypeName?: string | null;
  scheduledStartTime: string;
  scheduledEndTime: string;
  actualStartTime?: string | null;
  actualEndTime?: string | null;
  status: string;
  openingBalancePsw: number;
  closingBalancePsw: number;
  transactionCount: number;
  grossPsw: number;
  netPsw: number;
  taxPsw: number;
  cashPsw: number;
  mobileMoneyPsw: number;
  creditPsw: number;
}

export interface ShiftRevenueReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    sessions: number;
    transactionCount: number;
    grossPsw: number;
    netPsw: number;
    taxPsw: number;
    cashPsw: number;
    mobileMoneyPsw: number;
    creditPsw: number;
  };
  rows: ShiftRevenueReportRow[];
}

export interface DailyCashierSalesSessionRow {
  id: string;
  cashierId: string;
  cashierName: string;
  branchId: string;
  branchName: string;
  locationId?: string | null;
  locationName?: string | null;
  scheduledStartTime: string;
  scheduledEndTime: string;
  actualStartTime?: string | null;
  actualEndTime?: string | null;
  status: string;
  openingBalancePsw: number;
  closingBalancePsw?: number | null;
  totals: {
    transactionCount: number;
    grossPsw: number;
    netPsw: number;
    taxPsw: number;
    cashPsw: number;
    mtnPsw: number;
    telecelPsw: number;
    airtelPsw: number;
    creditPsw: number;
  };
}

export interface DailyCashierSalesTransactionRow {
  paymentId: string;
  sessionId?: string | null;
  parcelId: string;
  bookingCode: string;
  trackingCode: string;
  sourceBranchId: string;
  sourceBranchName: string | null;
  destinationBranchId: string;
  destinationBranchName: string | null;
  parcelDetails: string;
  parcelContent: string;
  payerName: string;
  payerTelephone?: string | null;
  whoPaid: string;
  cashierId?: string | null;
  cashierName: string;
  branchId?: string | null;
  branchName: string;
  locationId?: string | null;
  locationName?: string | null;
  cashierType: number;
  method: number;
  component: number;
  payer: number;
  grossAmountPsw: number;
  netAmountPsw: number;
  taxTotalPsw: number;
  receivedAt: string;
  receiptNo?: string | null;
}

export interface DailyCashierSalesToBePaidRow {
  parcelId: string;
  sessionId?: string | null;
  bookingCode: string;
  parcelDetails: string;
  parcelContent: string;
  senderName?: string | null;
  senderTelephone?: string | null;
  receiverName?: string | null;
  receiverTelephone?: string | null;
  plannedToBePaidPsw: number;
  createdAt: string;
}

export interface DailyCashierSalesReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    sessions: number;
    transactions: number;
    toBePaidPsw: number;
    grossPsw: number;
    netPsw: number;
    taxPsw: number;
  };
  paymentModeTotals: {
    cashPsw: number;
    mtnPsw: number;
    telecelPsw: number;
    airtelPsw: number;
    creditPsw: number;
  };
  cashierTypeTotals: {
    senderPsw: number;
    receiverPsw: number;
    deliveryPsw: number;
  };
  sessions: DailyCashierSalesSessionRow[];
  transactions: DailyCashierSalesTransactionRow[];
  toBePaidRows: DailyCashierSalesToBePaidRow[];
}

export interface DailyCashierSalesOptions {
  branches: Array<{ id: string; name: string }>;
  locations: Array<{ id: string; name: string; branchId: string }>;
}

export interface DailyCashierSalesCashierOption {
  id: string;
  name: string;
}

export type CustomerPaymentRole = 'all' | 'sender' | 'receiver';

export type CustomerPerformanceQuery = {
  from: string;
  to: string;
  branchId?: string;
  role: CustomerPaymentRole;
};

export type CustomerPerformanceRow = {
  customerId: string;
  customerName: string;
  telephone: string | null;
  senderPaidPsw: number;
  receiverPaidPsw: number;
  totalPaidPsw: number;
  paidParcels: number;
};

export type CustomerPerformanceBranch = { id: string; name: string };

export type CustomerPerformanceReport = {
  filters: CustomerPerformanceQuery & { branchName: string };
  generatedAt: string;
  rows: CustomerPerformanceRow[];
  summary: {
    payingCustomers: number;
    senderPaidPsw: number;
    receiverPaidPsw: number;
    totalPaidPsw: number;
  };
  kpis: {
    averagePerCustomerPsw: number | null;
    senderSharePct: number | null;
    receiverSharePct: number | null;
    repeatCustomers: number;
    repeatCustomerRatePct: number | null;
    topTenSharePct: number | null;
    previousTotalPaidPsw: number;
    collectionGrowthPct: number | null;
    previousFrom: string;
    previousTo: string;
  };
};

export type InactiveCustomersReport = {
  generatedAt: string;
  branchName: string;
  inactiveSince: string;
  inactiveDays: number;
  rows: Array<{
    customerId: string;
    customerName: string;
    telephone: string | null;
    lastPaymentAt: string;
    daysSincePayment: number;
  }>;
};

export type CustomerOverdueReport = {
  generatedAt: string;
  asOfDate: string;
  filters: CustomerOverdueQuery;
  summary: CustomerOverdueAmounts;
  rows: Array<
    CustomerOverdueAmounts & {
      customerId: string;
      customerName: string;
      telephone: string | null;
      oldestDueDate: string;
    }
  >;
};

export type InactiveCustomerDays = '30' | '60' | '90' | '180';
export type InactiveCustomerQuery = { branchId?: string; days: InactiveCustomerDays };
export type CustomerOverdueBand = 'all' | '1-30' | '31-60' | '61-90' | '91+';
export type CustomerOverdueQuery = { band: CustomerOverdueBand; customerSearch?: string };

export type CustomerOverdueAmounts = {
  overduePsw: number;
  bucket1To30Psw: number;
  bucket31To60Psw: number;
  bucket61To90Psw: number;
  bucket91PlusPsw: number;
};

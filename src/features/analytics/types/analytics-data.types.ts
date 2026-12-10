export type TrendPoint = { label: string; value: number };

/** Parcel figures from the parcel analytics report (booked from / received at the scope). */
export type ParcelAnalyticsData = {
  booked: number;
  received: number | null;
  delivered: number;
  inTransit: number;
  awaitingPickup: number;
  returned: number;
  cancelled: number;
  uncollected7Days: number;
  completionRatePercent: number;
  averageAgeDays: number;
  averageReceiptHours: number | null;
  volumeGrowthPercent: number | null;
  trend: TrendPoint[];
  statusBreakdown: TrendPoint[];
  topBranchesByVolume: TrendPoint[];
  branchCompletion: TrendPoint[];
  branchCount: number;
};

export type CashSessionRow = {
  id: string;
  date: string;
  cashierName: string;
  branchName: string;
  transactions: number;
  grossPsw: number;
};

/** Cash figures from the shift revenue report. */
export type CashAnalyticsData = {
  grossPsw: number;
  netPsw: number;
  taxPsw: number;
  transactions: number;
  sessions: number;
  paymentSplit: TrendPoint[];
  amounts: TrendPoint[];
  rows: CashSessionRow[];
};

/** Income and profit from the branch profitability report. */
export type ProfitAnalyticsData = {
  incomePsw: number;
  netProfitPsw: number;
  revenueByBranch: TrendPoint[];
};

/** The signed-in user's own work, from the personal analytics endpoint. */
export type PersonalAnalyticsData = {
  parcels: { booked: number; received: number; handedOver: number };
  takings: { payments: number; grossPsw: number; byMethod: TrendPoint[] };
  shifts: { sessions: number; completed: number };
  deliveries: { assigned: number; completed: number; returned: number };
  calls: { made: number; madeAnswered: number; answered: number };
};

/** A module's data, or why it has none. */
export type AnalyticsSource<T> = { allowed: boolean; data: T | null };

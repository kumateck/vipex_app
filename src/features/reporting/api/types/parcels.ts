export interface DeliveryPersonOption {
  id: string;
  name: string;
  branchId: string;
}

export interface DeliveryPerformanceOptions {
  branches: Array<{ id: string; name: string }>;
  riders: DeliveryPersonOption[];
  deliveryCashiers: DeliveryPersonOption[];
}

export interface DeliveryPerformanceStatusSummaryRow {
  status: string;
  count: number;
}

export interface DeliveryPerformanceReportRow {
  deliveryId: string;
  parcelId: string;
  mode: number;
  deliveryStatus: string;
  parcelStatus: number;
  riderUserId?: string | null;
  riderName?: string | null;
  deliveryCashierName: string | null;
  deliveryCashierUserId: string | null;
  destinationBranchId: string;
  destinationBranchName?: string | null;
  receiverName?: string | null;
  receiverPhone?: string | null;
  trackingCode: string;
  bookingCode: string;
  deliveryFeePsw: number;
  amountPaidPsw: number;
  plannedToBePaidPsw: number;
  dropoffAddress?: string | null;
  deliveredAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryPerformanceReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    deliveries: number;
    delivered: number;
    returnedToOffice: number;
    outForDelivery: number;
    deliveryFeesPsw: number;
    amountPaidPsw: number;
  };
  statusSummary: DeliveryPerformanceStatusSummaryRow[];
  rows: DeliveryPerformanceReportRow[];
}

export interface ParcelStatusSummaryRow {
  id: string;
  bookingCode: string;
  trackingCode: string;
  status: number;
  parcelDetails: string;
  parcelContent: string;
  chargePsw: number;
  plannedToBePaidPsw: number;
  sourceBranchId: string;
  sourceBranchName?: string | null;
  destinationBranchId: string;
  destinationBranchName?: string | null;
  senderName?: string | null;
  receiverName?: string | null;
  createdAt?: string | null;
  receivedAt?: string | null;
}

export interface ParcelStatusSummaryReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    parcels: number;
    chargePsw: number;
    toBePaidPsw: number;
  };
  summary: Array<{ status: number; count: number }>;
  rows: ParcelStatusSummaryRow[];
}

export interface StickerPrintUsageReportRow {
  id: string;
  bookingCode: string;
  trackingCode: string;
  copies: number;
  branchId?: string | null;
  branchName?: string | null;
  printedByName?: string | null;
  printedAt: string;
}

export interface StickerPrintUsageDailyTotal {
  day: string;
  prints: number;
  stickers: number;
}

export interface StickerPrintUsageBranchTotal {
  branchId: string | null;
  branchName: string | null;
  prints: number;
  stickers: number;
}

export interface StickerPrintUsageReport {
  filters: Record<string, unknown>;
  generatedAt: string;
  totals: {
    prints: number;
    stickers: number;
  };
  byDay: StickerPrintUsageDailyTotal[];
  byBranch: StickerPrintUsageBranchTotal[];
  rows: StickerPrintUsageReportRow[];
}

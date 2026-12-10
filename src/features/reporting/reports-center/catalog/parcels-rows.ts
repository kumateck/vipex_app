/** A parcel row (server: `areas/parcels.ts`); extra fields depend on the report. */
export interface ParcelRow {
  trackingCode: string;
  bookingCode: string | null;
  status: number;
  sourceName: string | null;
  destinationName: string | null;
  senderName: string | null;
  receiverName: string | null;
  receiverPhone: string | null;
  chargePsw: number;
  createdAt: string | null;
  receivedAt: string | null;
  ageDays?: number;
  consignmentCode?: string | null;
  dispatchedAt?: string | null;
  hoursInTransit?: number;
  confirmedAt?: string | null;
  loadedAt?: string | null;
  arrivedAt?: string | null;
  deliveredAt?: string | null;
  riderName?: string | null;
  address?: string | null;
  assignedAt?: string | null;
  returnedAt?: string | null;
}

export interface BookingRow {
  bookingCode: string | null;
  createdAt: string | null;
  sourceName: string | null;
  senderName: string | null;
  parcels: number;
  destinations: number;
  chargePsw: number;
  createdByName: string | null;
}

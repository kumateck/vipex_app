export type MergeCustomer = {
  id: string;
  fullname: string;
  customerType: number;
  telephone: string | null;
  telephone2: string | null;
  bookingTelephone: string | null;
  bookingTelephone2: string | null;
  bookingMergedIntoId: string | null;
  version: string;
};

export type CustomerBookingMergeInput = {
  sourceId: string;
  targetId: string;
  sourceVersion: string;
  targetVersion: string;
  telephone: string;
  telephone2: string;
  reason: string;
};

export type PersonalAnalyticsQuery = { from: string; to: string };

export type PersonalTakingsByMethod = {
  method: number;
  label: string;
  payments: number;
  grossPsw: number;
};

/** The signed-in user's own recorded work in a date range (inclusive days). */
export type PersonalAnalyticsReport = {
  filters: PersonalAnalyticsQuery;
  generatedAt: string;
  /** Parcels the user booked, received at an office, and handed over or delivered. */
  parcels: { booked: number; received: number; handedOver: number };
  /** Payments the user took as cashier, voided payments excluded. */
  takings: {
    payments: number;
    grossPsw: number;
    netPsw: number;
    taxPsw: number;
    byMethod: PersonalTakingsByMethod[];
  };
  /** Cashier shift sessions assigned to the user (cancelled sessions excluded). */
  shifts: { sessions: number; completed: number };
  /** Home deliveries where the user is the rider. */
  deliveries: { assigned: number; completed: number; returned: number };
  /** Calls the user started (and how many were answered), and calls the user answered. */
  calls: { made: number; madeAnswered: number; answered: number };
};

const PAYMENT_METHOD_LABELS: Record<number, string> = {
  0: 'Cash',
  1: 'MTN MoMo',
  2: 'Telecel Cash',
  3: 'AirtelTigo Money',
  4: 'Credit',
};

export function personalPaymentMethodLabel(method: number) {
  return PAYMENT_METHOD_LABELS[method] ?? `Method ${method}`;
}

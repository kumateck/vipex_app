import { CashierType, Payer, PaymentComponent, UserType } from '../../db/schemas/enums';
import { personalPaymentMethodLabel } from './personal-analytics';
import type { PersonalTakingsByMethod } from './personal-analytics';

export type DailySale = {
  id: string;
  receiptNo: string | null;
  occurredAt: string;
  voidedAt: string | null;
  bookingCode: string;
  trackingCode: string;
  source: string | null;
  destination: string | null;
  grossAmountPsw: number;
} & (
  | {
      kind: 'credit';
    }
  | {
      kind: 'payment';
      chargeLabel: string | null;
      cashierType: number;
      payer: number;
      component: number;
      method: number;
      netAmountPsw: number;
      taxTotalPsw: number;
    }
);

export type MyDailySalesReport = {
  date: string;
  generatedAt: string;
  transactions: DailySale[];
  totals: {
    creditPsw: number;
    posted: number;
    voided: number;
    grossPsw: number;
    netPsw: number;
    taxPsw: number;
  };
  byMethod: PersonalTakingsByMethod[];
};

type Viewer = {
  userType?: number | null;
  cashierType?: number | null;
  permissions?: readonly string[];
};

export function canViewMyDailySales(user: Viewer | null | undefined) {
  return Boolean(
    (user?.userType === UserType.CASHIER || user?.cashierType != null) &&
      (user.permissions?.includes('CanReadCashierSessions') ||
        user.permissions?.includes('CanViewReportCashierShifts')),
  );
}

const charges: Record<number, string> = {
  [PaymentComponent.PRINCIPAL]: 'Parcel charge',
  [PaymentComponent.DELIVERY_FEE]: 'Delivery fee',
  [PaymentComponent.OTHER]: 'Other charge',
};

const modules: Record<number, string> = {
  [CashierType.SENDING]: 'Sending',
  [CashierType.TOBEPAID]: 'Receiving',
  [CashierType.DELIVERY]: 'Delivery',
  [CashierType.FULL]: 'Full',
};

/** Common labels for the transaction list and its printout. Ghana uses UTC year-round. */
export function dailySaleDetails(row: DailySale) {
  const common = {
    time: row.occurredAt.slice(11, 19),
    reference: row.receiptNo?.trim() || row.id,
    route: `${row.source || '—'} → ${row.destination || '—'}`,
  };
  if (row.kind === 'credit') {
    return {
      ...common,
      module: 'Sending',
      paidBy: '—',
      charge: 'Parcel charge',
      methodLabel: 'On account',
      status: 'Credit issued',
    };
  }
  return {
    ...common,
    module: modules[row.cashierType] ?? 'Other',
    paidBy: row.payer === Payer.SENDER ? 'Sender' : 'Receiver',
    charge: row.chargeLabel ?? charges[row.component] ?? 'Other charge',
    methodLabel: personalPaymentMethodLabel(row.method),
    status: row.voidedAt ? 'Voided' : 'Posted',
  };
}

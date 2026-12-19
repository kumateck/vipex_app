import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { CashierType, PaymentComponent, PaymentMethod, Payer } from '@/db/schemas/enums';
import type { DailySale } from '@/shared/reporting';
import { salesDisplay } from '../../utils';
import { Transactions } from './transactions';
import { SalesPrint } from './sales-print';

test('prints all rows including separate delivery components, voids and credit', () => {
  const payment = {
    kind: 'payment',
    grossAmountPsw: 100,
    netAmountPsw: 100,
    taxTotalPsw: 0,
    cashierType: CashierType.DELIVERY,
    method: PaymentMethod.CASH,
    payer: Payer.RECIPIENT,
    bookingCode: 'BOOK-1',
    trackingCode: 'TRACK-1',
    source: 'Kumasi',
    destination: 'Accra',
    component: PaymentComponent.PRINCIPAL,
    occurredAt: '2026-12-18T07:30:00.000Z',
    chargeLabel: null,
    receiptNo: null,
    voidedAt: null,
  } as const;
  const transactions: DailySale[] = Array.from({ length: 30 }, (_, index) => ({
    ...payment,
    id: 'payment-' + index,
  }));
  transactions.push(
    { ...payment, id: 'fee', component: PaymentComponent.DELIVERY_FEE, receiptNo: 'FEE-31' },
    { ...payment, id: 'void', voidedAt: payment.occurredAt },
    { ...payment, id: 'sales-credit', kind: 'credit' },
  );
  const date = '2026-12-18';
  const display = salesDisplay({
    date,
    generatedAt: payment.occurredAt,
    transactions,
    totals: { posted: 31, voided: 1, creditPsw: 100, grossPsw: 3100, taxPsw: 0, netPsw: 3100 },
    byMethod: [{ label: 'Cash', method: 0, grossPsw: 3100, payments: 31 }],
  });
  const table = renderToStaticMarkup(
    <Transactions rows={display.rows.slice(-4)} fetching={false} />,
  );
  for (const value of [
    'FEE-31',
    'Delivery fee',
    'Voided',
    'Credit issued',
    'payment-29',
    'Parcel charge',
  ]) {
    expect(table).toContain(value);
  }
  const html = renderToStaticMarkup(
    <SalesPrint
      printRef={{ current: null }}
      company="Test"
      branch="Accra"
      cashier="Cashier A"
      date={date}
      generatedAt={payment.occurredAt}
      display={display}
    />,
  );
  expect(html.match(/BOOK-1/g)).toHaveLength(33);
  for (const value of [
    'Cashier A',
    date,
    'payment-29',
    '07:30:00',
    'Kumasi → Accra',
    'FEE-31',
    'Delivery fee',
    'Voided',
    'Credit issued',
    'sales-credit',
    '31.00',
  ]) {
    expect(html).toContain(value);
  }
});

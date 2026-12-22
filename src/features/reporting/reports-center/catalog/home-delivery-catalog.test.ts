import { describe, expect, test } from 'bun:test';
import { printOrientation } from '../../components/printable-report-layout';
import { CATALOG_REPORT_DEFS } from './catalog-reports';
import type { HomeDeliveryFeeRow } from './home-delivery-catalog';

const def = CATALOG_REPORT_DEFS['parcels-home-delivery-fees'];
const row = (deliveredAt: string, fee: number, amount: number): HomeDeliveryFeeRow => ({
  status: 'completed',
  bookingCode: 'BK-1',
  receiverName: 'Ama',
  receiverPhone: '0240000000',
  deliveredAt,
  deliveryFeePsw: fee,
  parcelAmountPsw: amount,
  totalPsw: fee + amount,
  riderName: 'Kofi',
  cashierName: 'Esi',
});
const build = (rows: HomeDeliveryFeeRow[]) =>
  def.build(rows as unknown as Record<string, unknown>[]);

describe('Home Delivery Fee Charges', () => {
  test('one day lists the deliveries with every requested column', () => {
    const view = build([row('2026-12-01T09:00:00', 2000, 5000)]);
    expect(view.sections.map((item) => item.heading)).toEqual(['Home Deliveries']);
    expect(view.sections[0]!.headers).toEqual([
      'Booking Code',
      'Receiver',
      'Telephone',
      'Delivery Date',
      'Delivery Fee',
      'Parcel Amount',
      'Total Amount',
      'Rider',
      'Delivery Cashier',
      'Status',
    ]);
    expect(view.summary.map((item) => item.value.replace(/[^\d.]/g, ''))).toEqual([
      '1',
      '20.00',
      '50.00',
      '70.00',
    ]);
    expect(printOrientation(view.sections)).toBe('landscape');
  });

  test('both statuses together add totals by status', () => {
    const view = build([
      row('2026-12-01T09:00:00', 2000, 5000),
      { ...row('2026-12-01T10:00:00', 1000, 0), status: 'awaiting-cashier', cashierName: null },
    ]);
    expect(view.sections.map((item) => item.heading)).toEqual([
      'Totals by Status',
      'Home Deliveries',
    ]);
    expect(view.sections[0]!.rows.map((cells) => cells.slice(0, 2))).toEqual([
      ['Awaiting cashier', '1'],
      ['Completed', '1'],
    ]);
    expect(view.sections[1]!.rows[1]!.slice(-2)).toEqual(['-', 'Awaiting cashier']);
  });

  test('a month adds totals by day; several months add totals by month', () => {
    const month = [
      row('2026-12-01T09:00:00', 2000, 5000),
      row('2026-12-01T10:00:00', 1000, 0),
      row('2026-12-02T09:00:00', 500, 100),
    ];
    const view = build(month);
    expect(view.sections.map((item) => item.heading)).toEqual(['Totals by Day', 'Home Deliveries']);
    expect(view.sections[0]!.rows.map((cells) => cells.slice(0, 2))).toEqual([
      ['2026-12-01', '2'],
      ['2026-12-02', '1'],
    ]);
    expect(view.sections[0]!.rows[0]![2]).toContain('30.00');

    const headings = build([...month, row('2026-11-30T09:00:00', 100, 100)]).sections;
    expect(headings.map((item) => item.heading)).toEqual([
      'Totals by Month',
      'Totals by Day',
      'Home Deliveries',
    ]);
  });
});

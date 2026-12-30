import { test, expect } from 'bun:test';
import { sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { BranchType } from '@/db/schemas/enums';
import { operationScope } from '@/server/features/reporting/operations/scope';
import { accountsReceipts, shiftSales } from '@/server/features/reporting/operations/sales';
import {
  stockItems,
  stockPeriods,
  stockStatusTotals,
} from '@/server/features/reporting/operations/stock';
import { salesPeriods, fillStockPeriods } from '@/server/features/reporting/operations/periods';
import type { ShiftSale, Confirmation, StockPeriod, StockItem } from '@/shared/reporting';

const user = {
  sub: 'viewer',
  email: 'test@example.com',
  companyId: 'c',
  branchType: BranchType.AGENCY,
  branchId: 'k',
  permissions: ['CanViewReportCashierShifts'],
};
const dates = { from: '2026-11-30', to: '2026-12-01' };
const tables = [
  'branches(id text, company_id text,name text)',
  'users(id text, company_id text,fullname text,employee_id text,location_id text)',
  'locations(id text,name text)',
  'receiving_offices(id text,name text)',
  'employees(id text,company_id text,department_id text)',
  'departments(id text,company_id text,name text)',
  'cashier_sessions_enhanced(id text,branch_id text,cashier_id text,scheduled_start_time timestamp,actual_start_time timestamp,actual_end_time timestamp,status text)',
  'parcel_return_handovers(parcel_id text,cashier_session_id text,principal_payment_id text,return_payment_id text)',
  'payments(id text,company_id text,branch_id text,parcel_id text,cashier_user_id text,gross_amount_psw bigint,method int,cashier_type int,payer int,component int,received_at timestamp,voided_at timestamp)',
  'daily_cash_confirmations(id text,company_id text,branch_id text,cashier_user_id text,location_id text,accountant_user_id text,confirmation_date timestamp,status int,counted_cash_psw bigint,counted_mtn_psw bigint,counted_telecel_psw bigint,counted_airtel_psw bigint)',
  'parcels(id text,company_id text,source_id text,destination_id text,status int,received_at timestamp,is_deleted boolean,cashier_session_id text,planned_tobepaid_psw bigint,processed_by text,received_by text,pickup_location_id text,receiving_office_id text,tracking_code text,booking_code text,parcel_details text,receiver_name_snapshot text)',
];

test('shift attribution, daily confirmations, receipt cutoff and year totals on PostgreSQL', async () => {
  await db.transaction(async (tx) => {
    for (const table of tables)
      await tx.execute(sql.raw('CREATE TEMP TABLE ' + table + ' ON COMMIT DROP'));
    await tx.execute(sql`INSERT INTO branches VALUES ('k','c','Kumasi'), ('a','c','Accra')`);
    await tx.execute(
      sql`INSERT INTO users VALUES ('u','c','Ama','e','l'), ('v','c','Joe',null,null)`,
    );
    await tx.execute(sql`INSERT INTO employees VALUES ('e','c','dep')`);
    await tx.execute(sql`INSERT INTO departments VALUES ('dep','c','Receiving')`);
    await tx.execute(sql`INSERT INTO cashier_sessions_enhanced VALUES
      ('s','k','u','2026-11-29','2026-11-30 08:00','2026-11-30 12:00','COMPLETED'),
      ('t','k','u','2026-11-30 13:00',null,'2026-12-01 01:00','COMPLETED'),
      ('v2','k','v','2026-12-01 08:00',null,'2026-12-01 13:00','COMPLETED'),
      ('j','k','v','2026-11-30',null,'2026-12-01','COMPLETED')`);
    await tx.execute(sql`INSERT INTO payments VALUES
      ('1','c','k','p','u',500,0,0,0,0,'2026-11-30 09:00',null),
      ('2','c','k','p','u',100,1,0,0,0,'2026-11-30 09:00',null),
      ('3','c','k','p','u',900,0,0,0,0,'2026-11-30 10:00',now()),
      ('4','c','k','p','u',300,0,2,1,1,'2026-12-01 00:10',null),
      ('5','c','k','r','u',200,2,1,1,0,'2026-11-30 16:00',null),
      ('6','c','a','p','u',999,0,0,0,0,'2026-11-30 11:00',null),
      ('7','c','k','p','v',1000,0,0,0,0,'2026-11-30 11:00',null)`);
    await tx.execute(sql`INSERT INTO parcel_return_handovers VALUES ('r','s','5',null)`);
    await tx.execute(sql`INSERT INTO daily_cash_confirmations VALUES
      ('1','c','k','u',null,'v','2026-11-30',1,800,100,200,0),
      ('2','c','k','u',null,'v','2026-12-01',0,900,0,0,0),
      ('3','c','k',null,null,'v','2026-11-30',2,1200,0,0,0)`);
    await tx.execute(sql`INSERT INTO parcels(id,company_id,source_id,destination_id,status,received_at,is_deleted,cashier_session_id,planned_tobepaid_psw,processed_by,received_by,pickup_location_id,receiving_office_id) VALUES
      ('p','c','k','a',5,'2026-11-30',false,'s',450,'u',null,null,null),
      ('due','c','k','a',1,null,false,'v2',600,'v',null,null,null),
      ('old','c','a','k',3,'2026-01-01',false,null,0,null,null,null,null),
      ('last','c','a','k',5,'2026-11-30 23:59:59.999',false,null,0,null,'u','l','o'),
      ('delivered','c','a','k',6,'2026-11-30',false,null,0,null,null,null,null),
      ('future','c','a','k',4,'2026-12-01',false,null,0,null,null,null,null),
      ('deleted','c','a','k',5,'2026-11-30',true,null,0,null,null,null,null),
      ('tenant','x','a','k',5,'2026-11-30',false,null,0,null,null,null,null),
      ('missing','c','a','k',5,null,false,null,0,null,null,null,null)`);
    const scope = operationScope(user, 'shift-sales', {
      ...dates,
      departmentId: 'dep',
      branchId: 'a',
    });
    const shifts = await tx.execute<ShiftSale>(shiftSales(scope));
    const receipts = await tx.execute<Confirmation>(accountsReceipts(scope));
    expect(shifts).toHaveLength(2);
    expect(shifts[0]).toMatchObject({ gross: 800, outstanding: 450, receiver: 200 });
    expect(salesPeriods(scope, shifts, receipts)[0]).toMatchObject({
      gross: 1100,
      payments: 4,
      sessions: 2,
      sender: 600,
      deliveryFee: 300,
      confirmed: 1100,
      unassigned: null,
    });
    const all = operationScope(user, 'shift-sales', dates);
    expect(await tx.execute(shiftSales(all))).toHaveLength(4);
    const selected = await tx.execute<ShiftSale>(shiftSales({ ...all, cashierId: 'v' }));
    expect(selected).toHaveLength(2);
    expect(selected[1]).toMatchObject({ payments: 0, gross: 0, outstanding: 600 });
    const totals = salesPeriods(all, [], await tx.execute<Confirmation>(accountsReceipts(all)));
    expect(totals[0]).toMatchObject({ confirmed: 1100, unassigned: 1200 });
    expect(totals[1]?.confirmed).toBeNull();
    const cutoff = operationScope(user, 'branch-stock', { to: '2026-11-30' });
    expect(await tx.execute(stockItems(cutoff))).toHaveLength(2);
    const byStatus = operationScope(user, 'branch-stock', {
      to: '2026-11-30',
      byStatus: true,
      waitingOnly: false,
      branchId: 'a',
    });
    expect(Array.from(await tx.execute(stockStatusTotals(byStatus)))).toEqual([
      { status: 3, count: 1 },
      { status: 5, count: 1 },
      { status: 6, count: 1 },
    ]);
    const delivered = { ...byStatus, status: 6 };
    expect(await tx.execute(stockItems(delivered))).toHaveLength(1);
    expect(
      fillStockPeriods(delivered, await tx.execute<StockPeriod>(stockPeriods(delivered))),
    ).toEqual([{ period: '2026-11', received: 1, waiting: 0 }]);
    expect(await tx.execute(stockStatusTotals({ ...byStatus, waitingOnly: true }))).toHaveLength(2);
    expect(
      Array.from(await tx.execute(stockStatusTotals({ ...byStatus, locationId: 'l' }))),
    ).toEqual([{ status: 5, count: 1 }]);
    expect(await tx.execute(stockItems({ ...byStatus, status: 0 }))).toHaveLength(0);
    const filtered = { ...cutoff, departmentId: 'dep', locationId: 'l', officeId: 'o' };
    expect(await tx.execute<StockItem>(stockItems(filtered))).toHaveLength(1);
    const year = operationScope(user, 'branch-stock', {
      from: '2026-01-01',
      to: '2026-12-31',
      monthly: true,
    });
    const periods = fillStockPeriods(year, await tx.execute<StockPeriod>(stockPeriods(year)));
    expect(periods).toHaveLength(12);
    expect(periods[1]?.received).toBe(0);
    expect(periods[10]).toEqual({ period: '2026-11', received: 2, waiting: 1 });
    expect(periods[11]?.waiting).toBe(1);
  });
});

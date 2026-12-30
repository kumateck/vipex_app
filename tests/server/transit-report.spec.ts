import { test, expect } from 'bun:test';
import { sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { BranchType, ParcelStatus } from '@/db/schemas/enums';
import { operationScope } from '@/server/features/reporting/operations/scope';
import {
  transitItems,
  transitPeriods,
  fillTransitPeriods,
} from '@/server/features/reporting/operations/transit';
import type { TransitPeriod } from '@/shared/reporting';

const user = {
  sub: 'u',
  email: 'u@example.test',
  companyId: 'c',
  branchId: 'k',
  branchType: BranchType.AGENCY,
};
const tables = [
  'branches(id text,name text)',
  'locations(id text,name text)',
  'consignments(id text,company_id text,code text)',
  'consignment_items(parcel_id text,consignment_id text,added_at timestamp,removed_at timestamp)',
  'audit_logs(company_id text,entity_type text,entity_id text,action text,metadata json,created_at timestamp)',
  'parcels(id text,company_id text,source_id text,destination_id text,status int,received_at timestamp,is_deleted boolean,pickup_location_id text,tracking_code text,booking_code text,parcel_details text,receiver_name_snapshot text,charge_psw bigint)',
];
test('dispatch date, receipt, reroutes and direction filters agree across transit views', async () => {
  await db.transaction(async (tx) => {
    for (const table of tables)
      await tx.execute(sql.raw('CREATE TEMP TABLE ' + table + ' ON COMMIT DROP'));
    await tx.execute(sql`INSERT INTO branches VALUES ('k','Kumasi'),('a','Accra')`);
    await tx.execute(sql`INSERT INTO locations VALUES ('l','Circle')`);
    await tx.execute(sql`INSERT INTO consignments VALUES ('s','c','S1')`);
    const moving = ParcelStatus.IN_TRANSIT;
    await tx.execute(sql`INSERT INTO parcels(id,company_id,source_id,destination_id,status,received_at,is_deleted,pickup_location_id,charge_psw) VALUES
 ('first','c','a','k',${moving},null,false,'l',100),
 ('next','c','a','k',${moving},null,false,'l',100),
 ('received','c','a','k',${ParcelStatus.ARRIVED_AT_DESTINATION},'2026-12-02',false,'l',200),
 ('out','c','k','a',${moving},null,false,null,300),
 ('removed','c','a','k',${moving},null,false,'l',100),
 ('forward','c','a','k',${moving},null,false,null,400),
 ('deleted','c','a','k',${moving},null,true,'l',100),
 ('foreign','x','a','k',${moving},null,false,'l',100)`);
    await tx.execute(sql`INSERT INTO consignment_items SELECT id,'s',
 CASE WHEN id='next' THEN '2026-12-01'::timestamp WHEN id='first' THEN '2026-11-30 23:59:59.999'::timestamp ELSE '2026-11-30'::timestamp END,
 CASE WHEN id IN ('removed','forward') THEN now() END FROM parcels`);
    await tx.execute(sql`INSERT INTO audit_logs VALUES
 ('c','parcel','forward','PARCEL_DESTINATION_CHANGED','{"phase":"forward"}','2026-10-01'),
 ('c','parcel','forward','PARCEL_DESTINATION_CHANGED','{"phase":"in_transit"}','2026-11-30')`);
    const query = { from: '2026-11-30', to: '2026-11-30', branchId: 'a' };
    const incoming = {
      ...operationScope(user, 'in-transit-in', query),
      now: new Date('2026-12-03T00:00:00Z'),
    };
    expect(await tx.execute(transitPeriods(incoming))).toMatchObject([
      { dispatched: 3, received: 1, inTransit: 2, overdue: 2, charges: 700 },
    ]);
    expect(await tx.execute(transitItems({ ...incoming, locationId: 'l' }))).toMatchObject([
      { hours: 48, days: 2 },
      { hours: 48, days: 2 },
    ]);
    const through = operationScope(user, 'in-transit-in', {
      to: query.to,
      waitingOnly: false,
      locationId: 'l',
      otherBranchId: 'a',
    });
    expect(await tx.execute(transitItems(through))).toHaveLength(1);
    expect(await tx.execute(transitItems({ ...through, originId: 'k' }))).toHaveLength(0);
    const outgoing = operationScope(user, 'in-transit-out', { ...query, otherBranchId: 'a' });
    expect(await tx.execute(transitItems(outgoing))).toMatchObject([
      { origin: 'Kumasi', branch: 'Accra' },
    ]);
    expect(await tx.execute(transitItems({ ...outgoing, page: 2 }))).toHaveLength(0);
    const year = operationScope({ ...user, branchType: BranchType.HEADOFFICE }, 'in-transit-out', {
      from: '2026-01-01',
      to: '2026-12-31',
      monthly: true,
    });
    const rows = fillTransitPeriods(year, await tx.execute<TransitPeriod>(transitPeriods(year)));
    expect(rows).toHaveLength(12);
    expect(rows[0]?.dispatched).toBe(0);
    expect(rows[10]?.dispatched).toBe(4);
    expect(rows[11]?.dispatched).toBe(1);
  });
});

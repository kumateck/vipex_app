import { createId } from '@paralleldrive/cuid2';
import { eq } from 'drizzle-orm';
import { db, sql } from '@/db/config';
import { branches, customers, payments, ParcelStatus } from '@/db/schemas';
import { createShelfPickupFixture } from '../../tests/utils/shelf-pickup-fixture';

export async function createParcelBenchmarkFixture(size: number) {
  const fixture = await createShelfPickupFixture();
  const base = await fixture.parcel();
  const otherBranches = Array.from({ length: 4 }, () => createId());
  const destinations = [fixture.branchId, ...otherBranches];
  const cleanup = async () => {
    await db.delete(payments).where(eq(payments.companyId, fixture.companyId));
    await fixture.cleanup();
  };

  try {
    const dispatchSender = createId();
    await db.insert(customers).values({
      id: dispatchSender,
      companyId: fixture.companyId,
      fullname: 'Synthetic Dispatch',
      createdBy: fixture.actor,
    });
    // A pool of distinct customers, so customer-ID estimates resemble production's spread.
    const customerPool = Math.max(100, Math.floor(size / 5));
    const customerPrefix = `${fixture.companyId.slice(0, 12)}-c-`;
    await sql`
      insert into customers (id, company_id, fullname, telephone, created_by)
      select ${customerPrefix} || n, ${fixture.companyId}, 'Bench Customer ' || n,
        '059' || lpad(n::text, 7, '0'), ${fixture.actor}
      from generate_series(1, ${customerPool}::int) as seed(n)
    `;
    await db.insert(branches).values(
      otherBranches.map((id, index) => ({
        id,
        companyId: fixture.companyId,
        name: `Synthetic destination ${index}`,
        createdBy: fixture.actor,
      })),
    );
    // Split historical traffic across five destinations and use fixed data distributions.
    await sql`
      insert into parcels (
        id, company_id, source_id, destination_id, booking_id, booking_code, tracking_code,
        return_tag, sender_id, receiver_id, parcel_details, parcel_content,
        status, created_by, charge_psw, planned_tobepaid_psw, received_at, created_at
      )
      select ${fixture.companyId.slice(0, 12)} || lpad(n::text, 8, '0'),
        ${fixture.companyId}, ${fixture.branchId},
        (${sql.array(destinations)}::text[])[(n % 5) + 1], ${base.bookingId},
        'BENCH-' || n, 'BENCH-TRACK-' || n,
        case when n % 17 = 0 then upper(${fixture.companyId.slice(0, 12)}) || '-R-' || n end,
        case when n % 53 = 0 then ${dispatchSender}
          else ${customerPrefix} || ((n * 7) % ${customerPool}::int + 1) end,
        ${customerPrefix} || (n % ${customerPool}::int + 1),
        'Synthetic box', 'Synthetic contents',
        case when n % 7 = 0 then ${ParcelStatus.DELIVERED_BY_OFFICE}::smallint else ${ParcelStatus.AWAITING_PICKUP}::smallint end,
        ${fixture.actor}, 2200, case when n % 3 = 0 then 0 else 2200 end,
        timezone('UTC', now()) - (n % 35) * interval '1 day',
        timezone('UTC', now()) - n * interval '3 minutes'
      from generate_series(1, ${size}::int) as seed(n)
    `;
    await sql`
      insert into payments (
        id, company_id, branch_id, parcel_id, cashier_user_id, gross_amount_psw,
        net_amount_psw, vat_psw, getfund_psw, nhil_psw, covid_psw, tax_total_psw
      )
      select 'p' || id, company_id, destination_id, id, ${fixture.actor}, 2200,
        2200, 0, 0, 0, 0, 0
      from parcels
      where company_id = ${fixture.companyId} and planned_tobepaid_psw = 0
    `;
    await sql.unsafe('analyze parcels; analyze payments; analyze customers');
    return {
      ...fixture,
      cleanup,
      returnTag: `${fixture.companyId.slice(0, 12).toUpperCase()}-R-255`,
    };
  } catch (error) {
    await cleanup();
    throw error;
  }
}

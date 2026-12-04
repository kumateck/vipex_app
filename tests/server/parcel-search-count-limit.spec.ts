import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { Elysia } from 'elysia';
import { db, sql } from '@/db/config';
import { rolePermissions } from '@/db/schemas';
import { routes } from '@/server/features/shipments/parcel-routes/queries';
import { listParcelsRepo } from '@/server/features/shipments/parcel-repositories/parcel-list.repository';
import { errorHandler } from '@/server/middlewares/error-handler';
import { PermissionKeys } from '@/shared/permissions/constants';
import { SEARCH_COUNT_LIMIT } from '@/shared/pagination/record-total';
import { createTestAccessToken } from '../utils/auth-session';
import { createShelfPickupFixture } from '../utils/shelf-pickup-fixture';

const app = new Elysia().use(errorHandler).group('/shipments/parcels', (app) => app.use(routes));
const TOTAL = SEARCH_COUNT_LIMIT + 6;

describe('parcel search totals stop counting at 1,000', () => {
  let fixture: Awaited<ReturnType<typeof createShelfPickupFixture>>;
  beforeAll(async () => {
    fixture = await createShelfPickupFixture();
    const first = await fixture.parcel();
    // Copy the fixture parcel so the company has more matches than the search count limit.
    await sql.begin(async (tx) => {
      await tx.unsafe(
        `create temp table cap_copies on commit drop as
         select p.*, g as copy_number from parcels p cross join generate_series(1, $2::int) g
         where p.id = $1`,
        [first.id, TOTAL - 1],
      );
      await tx.unsafe(`update cap_copies set id = left(id, 20) || '-' || copy_number,
        booking_code = booking_code || '-' || copy_number,
        tracking_code = tracking_code || '-' || copy_number, return_tag = null`);
      await tx.unsafe(`alter table cap_copies drop column copy_number`);
      await tx.unsafe(`insert into parcels select * from cap_copies`);
    });
  });
  afterAll(async () => {
    if (fixture) await fixture.cleanup();
  });
  const list = (search: string | null, offset = 0) =>
    listParcelsRepo({ companyId: fixture.companyId, search, limit: 20, offset });

  test('a broad search reports 1,000 as a lower bound', async () => {
    const page = await list('Shelf customer');
    expect(page.data).toHaveLength(20);
    expect(page.totalRecords).toBe(SEARCH_COUNT_LIMIT);
    expect(page.totalRecordsIsLowerBound).toBe(true);
  });

  test('a page past the limit counts far enough to stay reachable', async () => {
    const page = await list('Shelf customer', SEARCH_COUNT_LIMIT);
    expect(page.data).toHaveLength(TOTAL - SEARCH_COUNT_LIMIT);
    expect(page.totalRecords).toBe(TOTAL);
    expect(page.totalRecordsIsLowerBound).toBe(false);
  });

  test('lists without a search keep their exact total', async () => {
    const page = await list(null);
    expect(page.totalRecords).toBe(TOTAL);
    expect(page.totalRecordsIsLowerBound).toBe(false);
  });

  test('the HTTP response flags the capped total in its pagination meta', async () => {
    await db.insert(rolePermissions).values({
      companyId: fixture.companyId,
      roleId: fixture.roleId,
      permission: PermissionKeys.CanReadParcels,
    });
    const token = await createTestAccessToken({
      userId: fixture.actor,
      permissions: [PermissionKeys.CanReadParcels],
      branchId: fixture.branchId,
      companyId: fixture.companyId,
      roleId: fixture.roleId,
      email: `${fixture.actor}@example.test`,
    });
    const response = await app.handle(
      new Request(
        `http://localhost/shipments/parcels?companyId=${fixture.companyId}&search=Shelf%20customer`,
        { headers: { authorization: `Bearer ${token}` } },
      ),
    );
    expect(response.status).toBe(200);
    const { meta } = await response.json();
    expect(meta).toMatchObject({
      totalRecords: SEARCH_COUNT_LIMIT,
      totalRecordsIsLowerBound: true,
      hasNextPage: true,
    });
  });
});

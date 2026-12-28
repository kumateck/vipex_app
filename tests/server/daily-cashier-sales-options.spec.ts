import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { closeSql, db } from '@/db/config';
import { branches, locations } from '@/db/schemas';
import { listDailyCashierSalesOptionsRepo } from '@/server/features/reporting/repository';
import { createIsolatedSchemaFixture } from '../utils/isolated-schema-fixture';

const companyId = 'company';

describe.skipIf(process.env.CASHIER_SALES_OPTIONS_TEST !== '1')(
  'Daily Cashier Sales options',
  () => {
    let fixture: Awaited<ReturnType<typeof createIsolatedSchemaFixture>>;
    beforeAll(async () => {
      fixture = await createIsolatedSchemaFixture('vipex_cashier_options_test');
      const owner = (branchId: string) => (branchId === 'foreign' ? 'other' : companyId);
      const ids = ['east', 'west', 'foreign', 'deleted'];
      await db.insert(branches).values(
        ids.map((id) => ({
          id,
          name: id,
          companyId: owner(id),
          createdBy: 'admin',
          isDeleted: id === 'deleted',
        })),
      );
      await db.insert(locations).values(
        [...ids, 'closed'].map((id) => {
          const branchId = id === 'closed' ? 'east' : id;
          return {
            id: `${id}-office`,
            name: `${id} office`,
            branchId,
            companyId: owner(branchId),
            createdBy: 'admin',
            isDeleted: id === 'closed',
          };
        }),
      );
    });
    afterAll(async () => {
      await fixture?.cleanup();
      await closeSql();
    });

    test('head office gets active branches and locations of its company only', async () => {
      const options = await listDailyCashierSalesOptionsRepo({ companyId, branchId: null });
      expect(options.branches.map((row) => row.id)).toEqual(['east', 'west']);
      expect(options.locations).toEqual([
        { id: 'east-office', name: 'east office', branchId: 'east' },
        { id: 'west-office', name: 'west office', branchId: 'west' },
      ]);
    });

    test('a branch scope returns that branch only', async () => {
      const options = await listDailyCashierSalesOptionsRepo({ companyId, branchId: 'west' });
      expect(options.branches.map((row) => row.id)).toEqual(['west']);
      expect(options.locations.map((row) => row.id)).toEqual(['west-office']);
    });
  },
);

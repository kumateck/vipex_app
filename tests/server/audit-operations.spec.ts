import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { Elysia } from 'elysia';
import { closeSql } from '@/db/config';
import { auditOperationsRoutes } from '@/server/features/reporting/audit/operations';
import { errorHandler } from '@/server/middlewares/error-handler';
import { signAccessToken } from '@/server/utils/jwt';
import { seedAuditOperations } from '../utils/audit-operations-fixture';
import { createIsolatedSchemaFixture } from '../utils/isolated-schema-fixture';

const app = new Elysia()
  .use(errorHandler)
  .group('/v1/reports', (group) => group.use(auditOperationsRoutes));
const period = 'from=2026-10-22&to=2026-10-22';
const paths = [
  'parcel-lifecycle',
  'consignment-receiving',
  'internal-transfers',
  'discrepancies',
  'reconciliation-cases',
];

function request(path: string, token?: string, query = period) {
  return app.handle(
    new Request(`http://localhost/v1/reports/audit/operations/${path}?${query}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    }),
  );
}

test('each operations report requires authentication', async () => {
  for (const path of paths) expect((await request(path)).status).toBe(401);
});

describe.skipIf(process.env.AUDIT_OPERATIONS_TEST !== '1')(
  'operational audit reports with PostgreSQL',
  () => {
    let fixture: Awaited<ReturnType<typeof createIsolatedSchemaFixture>>;
    let auditor: string;
    let branch: string;
    let exceptionAuditor: string;

    beforeAll(async () => {
      fixture = await createIsolatedSchemaFixture('vipex_audit_operations_test');
      await seedAuditOperations();
      auditor = await signAccessToken({ sub: 'auditor' });
      branch = await signAccessToken({ sub: 'branch-staff' });
      exceptionAuditor = await signAccessToken({ sub: 'exception-auditor' });
    });

    afterAll(async () => {
      await fixture?.cleanup();
      await closeSql();
    });

    test('exports names and business codes across all operations reports', async () => {
      for (const path of paths) {
        const result = await request(path, auditor, period + '&format=csv');
        expect(result.status).toBe(200);
        const csv = await result.text();
        expect(csv.split('\r\n')[0]).not.toMatch(/Id(?:,|$)/);
        expect(csv).toContain('Ama Mensah');
        expect(csv).toContain('"Accra"');
        if (path === 'parcel-lifecycle') {
          expect(csv).toContain('"Kumasi"');
          expect(csv).toContain('"Central store"');
          expect(csv).toContain('"Delivered by Office"');
          expect(csv).toContain('"B-delivered"');
        }
        if (path === 'discrepancies') {
          expect(csv).toContain('"M-1"');
          expect(csv).toContain('"B-returned"');
        }
      }
    });

    test('enforces independent grants and branch selection', async () => {
      const finance = await signAccessToken({ sub: 'finance-only' });
      expect((await request('parcel-lifecycle', finance)).status).toBe(403);
      expect((await request('discrepancies', branch)).status).toBe(403);
      expect((await request('consignment-receiving', exceptionAuditor)).status).toBe(403);
      expect((await request('parcel-lifecycle', branch, period + '&branchId=kumasi')).status).toBe(
        403,
      );
      expect(
        (await request('parcel-lifecycle', auditor, period + '&branchId=foreign')).status,
      ).toBe(404);
    });

    test('shows the latest completed delivery only while a parcel is currently delivered', async () => {
      const response = await request(
        'parcel-lifecycle',
        branch,
        period + '&companyId=foreign-company',
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        period: { branchId: 'accra' },
        data: [
          { parcelId: 'deleted', deleted: true, deliveryId: null },
          { parcelId: 'delivered', deliveryId: 'real', deliveredAt: '2026-10-23T00:00:00.000Z' },
          { parcelId: 'pending', holderWarehouseId: 'warehouse' },
          { parcelId: 'returned', deliveryId: null, hasException: true },
        ],
        totals: {
          totalRecords: 4,
          received: 2,
          delivered: 1,
          returned: 1,
          inTransit: 1,
          deleted: 1,
        },
      });
      const incoming = await request(
        'parcel-lifecycle',
        auditor,
        period + '&branchId=kumasi&exceptionsOnly=true',
      );
      expect(await incoming.json()).toMatchObject({ totals: { totalRecords: 2, exceptions: 2 } });
    });

    test('ties manifest totals to active items and preserves empty and signed-off exception manifests', async () => {
      const result = await request('consignment-receiving', auditor, period + '&pageSize=1');
      expect(result.status).toBe(200);
      expect(await result.json()).toMatchObject({
        data: [{ consignmentId: 'empty', parcelId: null }],
        totals: {
          totalRecords: 4,
          consignments: 3,
          expectedItems: 2,
          arrivedItems: 1,
          missingItems: 1,
        },
        meta: { hasNextPage: true },
      });
      const missing = await request(
        'consignment-receiving',
        auditor,
        period + '&exceptionsOnly=true',
      );
      expect(await missing.json()).toMatchObject({
        data: [
          { consignmentId: 'flagged', hasException: true },
          { consignmentId: 'manifest', parcelId: 'pending', missing: true },
        ],
        totals: { totalRecords: 2, exceptionRows: 2 },
      });
    });

    test('counts pending transfers once and preserves their individual parcels in CSV', async () => {
      const result = await request('internal-transfers', branch, period + '&pendingOnly=true');
      expect(result.status).toBe(200);
      expect(await result.json()).toMatchObject({
        data: [{ parcelId: 'pending' }, { parcelId: 'returned' }],
        totals: { totalRecords: 2, transfers: 1, parcelItems: 2, pendingTransfers: 1 },
      });
      const download = await request('internal-transfers', branch, period + '&format=csv');
      expect(download.headers.get('content-type')).toContain('text/csv');
      expect(download.headers.get('cache-control')).toBe('private, no-store');
      const csv = await download.text();
      expect(csv.trim().split('\r\n')).toHaveLength(4);
      expect(csv).toContain('"Kojo Boateng"');
      expect(csv).not.toContain('"branch-staff"');
    });

    test('retains discrepancies without a parcel and omits unscoped branch records', async () => {
      const result = await request('discrepancies', exceptionAuditor, period + '&openOnly=true');
      expect(result.status).toBe(200);
      expect(await result.json()).toMatchObject({
        data: [{ discrepancyId: 'unmatched', parcelId: null, consignmentId: 'manifest' }],
        totals: { totalRecords: 1, open: 1, withoutParcel: 1 },
      });
      const all = await request('discrepancies', auditor);
      expect(await all.json()).toMatchObject({
        totals: { totalRecords: 3, resolved: 1, withoutParcel: 2 },
      });
    });

    test('reports approval and execution without treating approval as a completed correction', async () => {
      const result = await request('reconciliation-cases', exceptionAuditor);
      expect(result.status).toBe(200);
      expect(await result.json()).toMatchObject({
        currency: 'GHS',
        data: [
          { caseId: 'executed', executedByUserId: 'auditor', voidedPaymentCount: 2 },
          { caseId: 'open-approved', approvedByUserId: 'auditor', executedAt: null },
          { caseId: 'requested', proposedChargePsw: 100 },
        ],
        totals: { totalRecords: 3, open: 2, executed: 1, voidedPayments: 2 },
      });
      const open = await request(
        'reconciliation-cases',
        exceptionAuditor,
        period + '&openOnly=true',
      );
      expect(await open.json()).toMatchObject({ totals: { totalRecords: 2, executed: 0 } });
    });
  },
);

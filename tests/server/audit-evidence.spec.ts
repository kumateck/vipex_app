import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { Elysia } from 'elysia';
import { closeSql, sql } from '@/db/config';
import { auditEvidenceRoutes } from '@/server/features/reporting/audit/evidence';
import { errorHandler } from '@/server/middlewares/error-handler';
import { signAccessToken } from '@/server/utils/jwt';
import { seedAuditEvidence } from '../utils/audit-evidence-fixture';
import { createIsolatedSchemaFixture } from '../utils/isolated-schema-fixture';

const app = new Elysia()
  .use(errorHandler)
  .group('/v1/reports', (group) => group.use(auditEvidenceRoutes));
const period = 'from=2026-10-22&to=2026-10-22';
const paths = [
  'trial-balance',
  'journal-lines',
  'cash-confirmations',
  'bank-settlements',
  'parcel-payments',
];

function request(path: string, query = period, token?: string) {
  return app.handle(
    new Request(`http://localhost/v1/reports/audit/evidence/${path}?${query}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    }),
  );
}

test('all evidence routes require authentication', async () => {
  for (const path of paths) expect((await request(path)).status).toBe(401);
});

describe.skipIf(process.env.AUDIT_EVIDENCE_TEST !== '1')('audit evidence with PostgreSQL', () => {
  let fixture: Awaited<ReturnType<typeof createIsolatedSchemaFixture>>;
  let auditor: string;
  let branchAuditor: string;

  beforeAll(async () => {
    fixture = await createIsolatedSchemaFixture('vipex_audit_evidence_test');
    await seedAuditEvidence();
    auditor = await signAccessToken({ sub: 'auditor' });
    branchAuditor = await signAccessToken({ sub: 'branch-auditor' });
  });

  afterAll(async () => {
    await fixture?.cleanup();
    await closeSql();
  });

  test('omits internal keys in every financial export including voidedBy', async () => {
    for (const path of paths) {
      const result = await request(path, period + '&format=csv', auditor);
      expect(result.status).toBe(200);
      const csv = await result.text();
      expect(csv.split('\r\n')[0]).not.toMatch(/(?:Id|voidedBy)(?:,|$)/);
      expect(csv).not.toContain('"auditor"');
      expect(csv).not.toContain('Test User');
      if (path === 'parcel-payments') {
        expect(csv).toContain('voidedByName');
        expect(csv).toContain('"Ama Mensah"');
      }
    }
  });

  test('enforces independent evidence grants, accounting enablement and branch scope', async () => {
    const logsOnly = await signAccessToken({ sub: 'logs-only' });
    const disabled = await signAccessToken({ sub: 'disabled-company' });
    expect((await request('parcel-payments', period, logsOnly)).status).toBe(403);
    expect((await request('cash-confirmations', period, branchAuditor)).status).toBe(403);
    expect((await request('trial-balance', period, disabled)).status).toBe(403);
    expect((await request('parcel-payments', period, disabled)).status).toBe(200);
    expect((await request('parcel-payments', period + '&branchId=foreign', auditor)).status).toBe(
      404,
    );
    expect(
      (await request('parcel-payments', period + '&branchId=kumasi', branchAuditor)).status,
    ).toBe(403);
  });

  test('ties opening and closing balances to the posted journal, with end-of-day inclusion', async () => {
    const trial = await request('trial-balance', period + '&branchId=accra', auditor);
    expect(trial.status).toBe(200);
    expect(await trial.json()).toMatchObject({
      data: [
        { accountId: 'cash', openingDebitPsw: 100, periodDebitPsw: 500, closingDebitPsw: 600 },
        { accountId: 'income', openingCreditPsw: 100, periodCreditPsw: 500, closingCreditPsw: 600 },
      ],
      totals: { periodDifferencePsw: 0, closingDifferencePsw: 0 },
    });
    const csv = await request('trial-balance', period + '&branchId=accra&format=csv', auditor);
    expect(csv.status).toBe(200);
    expect(csv.headers.get('content-disposition')).toContain('trial-balance-2026-10-22');
    expect(await csv.text()).toContain('"101","Cash","Asset",100,0,500,0,600,0');
    const journal = await request('journal-lines', period + '&sourceType=2&pageSize=1', auditor);
    expect(journal.status).toBe(200);
    expect(await journal.json()).toMatchObject({
      data: [
        {
          entryId: 'movement',
          lineId: 'movement-credit',
          approvedByName: null,
          branchName: 'Accra',
          sourceId: 'expense-1',
          sourceReference: 'EXP-101',
          branchId: 'accra',
        },
      ],
      totals: { totalRecords: 2, debitPsw: 500, creditPsw: 500 },
      meta: { hasNextPage: true },
    });
  });

  test('keeps channel-level variances visible even when the recorded amounts net to zero', async () => {
    const result = await request('cash-confirmations', period + '&exceptionsOnly=true', auditor);
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({
      data: [
        { confirmationId: 'offsetting', hasException: true },
        { confirmationId: 'pending', hasException: true },
      ],
      totals: { totalRecords: 2, exceptions: 2, expectedPsw: 200, countedPsw: 200 },
    });
  });

  test('lists missing bank references and settlement variances as exceptions', async () => {
    const result = await request('bank-settlements', period + '&exceptionsOnly=true', auditor);
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({
      data: [
        { settlementId: 'no-reference', hasException: true },
        { settlementId: 'short-banked', hasException: true, bankReference: 'REF-3' },
      ],
      totals: {
        totalRecords: 2,
        exceptions: 2,
        expectedAmountPsw: 200,
        bankedAmountPsw: 180,
        variancePsw: -20,
      },
    });
  });

  test('keeps credit and voids separate from receipts and escapes CSV cells', async () => {
    const result = await request(
      'parcel-payments',
      period + '&companyId=foreign-company',
      branchAuditor,
    );
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({
      period: { branchId: 'accra' },
      data: [
        { paymentId: 'credit' },
        { paymentId: 'receipt', parcelDeleted: true },
        { paymentId: 'void' },
      ],
      totals: {
        totalRecords: 3,
        receivedGrossPsw: 120,
        receivedNetPsw: 100,
        receivedTaxPsw: 20,
        creditGrossPsw: 120,
        voidedGrossPsw: 120,
      },
    });
    const csv = await request(
      'parcel-payments',
      period + '&status=received&format=csv',
      branchAuditor,
    );
    expect(csv.headers.get('content-type')).toContain('text/csv');
    expect(csv.headers.get('cache-control')).toBe('private, no-store');
    const content = await csv.text();
    expect(content).toContain(`"'=DANGEROUS()"`);
    expect(content.trim().split('\r\n')).toHaveLength(2);
  });

  test('rejects invalid dates, CSV pagination and oversized exports', async () => {
    for (const query of [
      'from=2026-02-30&to=2026-03-01',
      'from=2026-10-23&to=2026-10-22',
      period + '&format=csv&page=1',
    ]) {
      expect((await request('parcel-payments', query, auditor)).status).toBe(400);
    }
    await sql`insert into payments (id, company_id, parcel_id, branch_id, cashier_user_id, received_at,
      gross_amount_psw, net_amount_psw, tax_total_psw, vat_psw, getfund_psw, nhil_psw, covid_psw)
      select 'bulk-' || n, 'company', 'parcel', 'accra', 'auditor', timestamp '2026-10-24',
        1, 1, 0, 0, 0, 0, 0 from generate_series(1, 5001) n`;
    const oversizedPeriod = 'from=2026-10-24&to=2026-10-24';
    expect(
      (await request('parcel-payments', oversizedPeriod + '&format=csv', auditor)).status,
    ).toBe(422);
    const page = await request('parcel-payments', oversizedPeriod + '&pageSize=1', auditor);
    expect(await page.json()).toMatchObject({ meta: { totalRecords: 5001, pageSize: 1 } });
  });
});

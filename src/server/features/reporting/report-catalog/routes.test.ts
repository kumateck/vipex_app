import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { Elysia } from 'elysia';
import { BranchType } from '@/db/schemas/enums';
import * as authRepository from '@/server/features/auth/repository';
import * as jwt from '@/server/utils/jwt';
import { PermissionKeys } from '@/shared/permissions/constants';
import { reportCatalogRoutes } from './routes';
import * as run from './run';

const now = new Date();
const session = {
  id: 'session',
  userId: 'user-1',
  deviceId: null,
  activeBranchId: null,
  activeLocationId: null,
  tokenHash: 'hash',
  expiresAt: new Date(Date.now() + 60_000),
  createdAt: now,
  revokedAt: null,
  replacedByHash: null,
  userAgent: null,
  ip: null,
  permissionsSnapshot: [
    PermissionKeys.CanViewReportParcelsAging,
    PermissionKeys.CanViewReportParcelsBookings,
    PermissionKeys.CanViewReportParcelsHomeDeliveryFees,
  ],
};
const response = { generatedAt: now.toISOString(), truncated: false, rowLimit: 5000, rows: [] };

const restorations: Array<() => void> = [];
function dependencies(branchType: number) {
  const verify = spyOn(jwt, 'verifyAccessToken').mockResolvedValue({
    sub: 'user-1',
    sid: 'session',
    email: 'user@example.test',
    companyId: 'company-1',
    branchId: 'branch-1',
    branchType,
    iat: 0,
    exp: 0,
  });
  const getSession = spyOn(authRepository, 'findRefreshTokenByIdRepo').mockResolvedValue(session);
  const runReport = spyOn(run, 'runCatalogReport').mockResolvedValue(response);
  restorations.push(
    () => verify.mockRestore(),
    () => getSession.mockRestore(),
    () => runReport.mockRestore(),
  );
  return { getSession, runReport };
}
let mocks: ReturnType<typeof dependencies>;
beforeEach(() => {
  mocks = dependencies(BranchType.AGENCY);
});
afterEach(() => {
  for (const restore of restorations.splice(0).reverse()) restore();
});

const app = new Elysia()
  .onError(({ error, set }) => {
    if ('status' in error && typeof error.status === 'number') set.status = error.status;
    return { message: 'message' in error ? error.message : 'Request failed' };
  })
  .group('/v1/reports', (router) => router.use(reportCatalogRoutes));

function request(path: string, authenticated = true) {
  return app.handle(
    new Request(`http://localhost/v1/reports/catalog/${path}`, {
      headers: authenticated ? { authorization: 'Bearer test' } : {},
    }),
  );
}

describe('report catalog endpoints', () => {
  test('require authentication', async () => {
    expect((await request('parcels-aging', false)).status).toBe(401);
    expect(mocks.runReport).not.toHaveBeenCalled();
  });

  test("require the report's own permission", async () => {
    expect((await request('parcels-uncollected')).status).toBe(403);
    expect(mocks.runReport).not.toHaveBeenCalled();
  });

  test('lock a branch user to their own branch', async () => {
    const res = await request('parcels-aging?branchId=branch-2');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(response);
    const [report, scope] = mocks.runReport.mock.calls[0]!;
    expect(report.key).toBe('parcels-aging');
    expect(scope).toMatchObject({ companyId: 'company-1', branchId: 'branch-1' });
  });

  test('pass the home delivery fee filters on and reject unknown values', async () => {
    const path = 'parcels-home-delivery-fees?from=2026-12-01&to=2026-12-07';
    expect((await request(`${path}&deliveryStatus=lost`)).status).toBeGreaterThanOrEqual(400);
    expect(mocks.runReport).not.toHaveBeenCalled();
    const res = await request(`${path}&deliveryStatus=awaiting-cashier&feeCharge=no-fee`);
    expect(res.status).toBe(200);
    expect(mocks.runReport.mock.calls[0]![1]).toMatchObject({
      deliveryStatus: 'awaiting-cashier',
      feeCharge: 'no-fee',
    });
  });

  test('reject a dated report without a valid range before reading', async () => {
    expect((await request('parcels-bookings')).status).toBe(400);
    expect((await request('parcels-bookings?from=2026-12-07&to=2026-12-01')).status).toBe(400);
    expect(mocks.runReport).not.toHaveBeenCalled();
    expect((await request('parcels-bookings?from=2026-12-01&to=2026-12-07')).status).toBe(200);
  });
});

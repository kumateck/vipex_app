import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { Elysia } from 'elysia';
import { BranchType } from '@/db/schemas/enums';
import * as authRepository from '@/server/features/auth/repository';
import * as jwt from '@/server/utils/jwt';
import { PermissionKeys } from '@/shared/permissions/constants';
import { reportingRoutes } from './routes';
import * as repo from './repository';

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
  permissionsSnapshot: [PermissionKeys.CanViewReportParcelsDeliveryPerformance],
};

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
  const options = spyOn(repo, 'listDeliveryOptionsRepo').mockResolvedValue({
    branches: [],
    riders: [],
    deliveryCashiers: [],
  });
  const rows = spyOn(repo, 'listDeliveryPerformanceReportRowsRepo').mockResolvedValue([]);
  restorations.push(
    () => verify.mockRestore(),
    () => getSession.mockRestore(),
    () => options.mockRestore(),
    () => rows.mockRestore(),
  );
  return { getSession, options, rows, verify };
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
  .group('/v1/reports', (router) => router.use(reportingRoutes));

function request(path: string, authenticated = true) {
  return app.handle(
    new Request(`http://localhost/v1/reports/delivery-performance${path}`, {
      headers: authenticated ? { authorization: 'Bearer test' } : {},
    }),
  );
}

const range = '?from=2026-12-01&to=2026-12-23';
describe('Delivery Performance route access', () => {
  test('both routes require authentication and report permission', async () => {
    mocks.getSession.mockResolvedValue({
      ...session,
      permissionsSnapshot: [PermissionKeys.CanReadUsers, PermissionKeys.CanReadBranches],
    });
    for (const path of ['/options', range]) {
      expect((await request(path, false)).status).toBe(401);
      expect((await request(path)).status).toBe(403);
    }
    expect(mocks.options).not.toHaveBeenCalled();
    expect(mocks.rows).not.toHaveBeenCalled();
  });

  test('branch users can load options and data without directory permissions, limited to their branch', async () => {
    expect((await request('/options')).status).toBe(200);
    expect(mocks.options.mock.calls[0]?.[0]).toMatchObject({
      companyId: 'company-1',
      branchId: 'branch-1',
    });
    expect(
      (await request(range + '&branchId=other&riderUserId=rider&deliveryCashierUserId=cashier'))
        .status,
    ).toBe(200);
    expect(mocks.rows.mock.calls[0]?.[0]).toMatchObject({
      companyId: 'company-1',
      branchId: 'branch-1',
      riderUserId: 'rider',
      deliveryCashierUserId: 'cashier',
    });
  });

  test('head office can load all options and select a destination and cashier independently', async () => {
    mocks.verify.mockResolvedValue({
      sub: 'user-1',
      sid: 'session',
      email: 'user@example.test',
      companyId: 'company-1',
      branchId: 'hq',
      branchType: BranchType.HEADOFFICE,
      iat: 0,
      exp: 0,
    });
    expect((await request('/options')).status).toBe(200);
    expect(mocks.options.mock.calls[0]?.[0]).toMatchObject({
      companyId: 'company-1',
      branchId: null,
    });
    expect((await request(range + '&branchId=west&deliveryCashierUserId=cashier')).status).toBe(
      200,
    );
    expect(mocks.rows.mock.calls[0]?.[0]).toMatchObject({
      companyId: 'company-1',
      branchId: 'west',
      riderUserId: null,
      deliveryCashierUserId: 'cashier',
    });
  });

  test('reject invalid filter identifiers and reversed dates', async () => {
    expect((await request(range + '&deliveryCashierUserId=bad!')).status).toBeGreaterThanOrEqual(
      400,
    );
    expect((await request('?from=2026-12-23&to=2026-12-01')).status).toBe(400);
    expect(mocks.rows).not.toHaveBeenCalled();
  });
});

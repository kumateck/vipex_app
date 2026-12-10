import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { Elysia } from 'elysia';
import * as authRepository from '@/server/features/auth/repository';
import * as jwt from '@/server/utils/jwt';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { PersonalAnalyticsReport } from '@/shared/reporting';
import { personalAnalyticsRoutes } from './routes';
import * as service from './service';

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
  permissionsSnapshot: [PermissionKeys.CanViewPersonalAnalytics],
};
const report = { filters: { from: '2026-12-01', to: '2026-12-07' } } as PersonalAnalyticsReport;

const restorations: Array<() => void> = [];
function dependencies() {
  const verify = spyOn(jwt, 'verifyAccessToken').mockResolvedValue({
    sub: 'user-1',
    sid: 'session',
    email: 'user@example.test',
    companyId: 'company-1',
    branchId: 'branch-1',
    iat: 0,
    exp: 0,
  });
  const getSession = spyOn(authRepository, 'findRefreshTokenByIdRepo').mockResolvedValue(session);
  const getReport = spyOn(service, 'getPersonalAnalyticsReport').mockResolvedValue(report);
  restorations.push(
    () => verify.mockRestore(),
    () => getSession.mockRestore(),
    () => getReport.mockRestore(),
  );
  return { getSession, getReport };
}
let mocks: ReturnType<typeof dependencies>;
beforeEach(() => {
  mocks = dependencies();
});
afterEach(() => {
  for (const restore of restorations.splice(0).reverse()) restore();
});

const app = new Elysia()
  .onError(({ error, set }) => {
    if ('status' in error && typeof error.status === 'number') set.status = error.status;
    return { message: 'message' in error ? error.message : 'Request failed' };
  })
  .group('/v1/reports', (router) => router.use(personalAnalyticsRoutes));

function request(query: string, authenticated = true) {
  return app.handle(
    new Request(`http://localhost/v1/reports/personal-analytics?${query}`, {
      headers: authenticated ? { authorization: 'Bearer test' } : {},
    }),
  );
}
const range = 'from=2026-12-01&to=2026-12-07';

describe('personal analytics endpoint', () => {
  test('requires authentication', async () => {
    expect((await request(range, false)).status).toBe(401);
    expect(mocks.getReport).not.toHaveBeenCalled();
  });

  test('requires the personal analytics permission', async () => {
    mocks.getSession.mockResolvedValue({
      ...session,
      permissionsSnapshot: [PermissionKeys.CanViewReportParcelsStatusSummary],
    });
    expect((await request(range)).status).toBe(403);
    expect(mocks.getReport).not.toHaveBeenCalled();
  });

  test('reads only the signed-in user in their own company', async () => {
    const response = await request(`${range}&userId=user-2&companyId=company-2`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(report);
    expect(mocks.getReport).toHaveBeenCalledTimes(1);
    expect(mocks.getReport.mock.calls[0]?.[0]).toMatchObject({
      companyId: 'company-1',
      userId: 'user-1',
      from: '2026-12-01',
      to: '2026-12-07',
    });
  });

  test('rejects a reversed date range before reading', async () => {
    expect((await request('from=2026-12-07&to=2026-12-01')).status).toBe(400);
    expect(mocks.getReport).not.toHaveBeenCalled();
  });
});

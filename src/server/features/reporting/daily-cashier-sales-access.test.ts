import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { Elysia } from 'elysia';
import { BranchType, CashierType, UserType } from '@/db/schemas/enums';
import * as authRepository from '@/server/features/auth/repository';
import * as jwt from '@/server/utils/jwt';
import { PermissionKeys } from '@/shared/permissions/constants';
import { reportingRoutes } from './routes';
import * as repo from './repository';

const claims = {
  sub: 'user-1',
  sid: 'session',
  email: 'user@example.test',
  companyId: 'company-1',
  branchId: 'branch-1',
  branchType: BranchType.HEADOFFICE as number,
  userType: UserType.STAFF as number,
  cashierType: null as number | null,
  iat: 0,
  exp: 0,
};
const refreshRow = {
  id: 'session',
  userId: 'user-1',
  deviceId: null,
  activeBranchId: null,
  activeLocationId: null,
  tokenHash: 'hash',
  expiresAt: new Date(Date.now() + 60_000),
  createdAt: new Date(),
  revokedAt: null,
  replacedByHash: null,
  userAgent: null,
  ip: null,
  permissionsSnapshot: [PermissionKeys.CanViewReportCashierShifts] as string[],
};
const start = new Date('2026-12-23T08:00:00Z');
const cashierSession = (id: string) => ({
  id: `session-${id}`,
  cashierId: id,
  cashierName: id,
  branchId: 'east',
  branchName: 'East',
  locationId: 'office',
  locationName: 'Office',
  scheduledStartTime: start,
  scheduledEndTime: start,
  actualStartTime: start,
  actualEndTime: null,
  status: 'OPEN',
  openingBalancePsw: 0,
  closingBalancePsw: null,
});

function dependencies() {
  return {
    verify: spyOn(jwt, 'verifyAccessToken').mockResolvedValue(claims),
    refresh: spyOn(authRepository, 'findRefreshTokenByIdRepo').mockResolvedValue(refreshRow),
    options: spyOn(repo, 'listDailyCashierSalesOptionsRepo').mockResolvedValue({
      branches: [{ id: 'east', name: 'East' }],
      locations: [{ id: 'office', name: 'Office', branchId: 'east' }],
    }),
    sessions: spyOn(repo, 'listDailyCashierSalesSessionsRepo').mockResolvedValue([
      cashierSession('ama'),
      cashierSession('user-1'),
    ] as never),
    transactions: spyOn(repo, 'listDailyCashierSalesTransactionsRepo').mockResolvedValue([]),
    toBePaid: spyOn(repo, 'listDailyCashierSalesToBePaidRowsRepo').mockResolvedValue([]),
  };
}
let mocks: ReturnType<typeof dependencies>;
beforeEach(() => {
  mocks = dependencies();
});
afterEach(() => {
  for (const mock of Object.values(mocks)) mock.mockRestore();
});

const app = new Elysia()
  .onError(({ error, set }) => {
    if ('status' in error && typeof error.status === 'number') set.status = error.status;
    return { message: 'message' in error ? error.message : 'Request failed' };
  })
  .group('/v1/reports', (router) => router.use(reportingRoutes));
const get = (path: string) =>
  app.handle(
    new Request(`http://localhost/v1/reports/daily-cashier-sales${path}`, {
      headers: { authorization: 'Bearer test' },
    }),
  );
const date = '?date=2026-12-23';

describe('Daily Cashier Sales access', () => {
  test('a head-office auditor with only the report grant loads locations, cashiers and sales', async () => {
    const options = await get('/options');
    expect(options.status).toBe(200);
    expect((await options.json()).locations).toHaveLength(1);
    expect(mocks.options.mock.calls[0]?.[0]).toMatchObject({
      companyId: 'company-1',
      branchId: null,
    });

    const cashiers = await get(`/cashiers${date}&branchId=east&locationId=office`);
    expect((await cashiers.json()).map((row: { id: string }) => row.id)).toEqual(['ama', 'user-1']);

    const report = await get(`${date}&branchId=east&cashierUserId=ama`);
    expect((await report.json()).filters).toMatchObject({ branchId: 'east', cashierUserId: 'ama' });
  });

  test('branch staff stay in their own branch', async () => {
    mocks.verify.mockResolvedValue({ ...claims, branchType: BranchType.AGENCY });
    await get('/options');
    expect(mocks.options.mock.calls[0]?.[0]).toMatchObject({ branchId: 'branch-1' });
    await get(`/cashiers${date}&branchId=east`);
    expect(mocks.sessions.mock.calls[0]?.[0]).toMatchObject({ branchId: 'branch-1' });
  });

  test('a cashier gets no choices and only their own sales', async () => {
    mocks.verify.mockResolvedValue({
      ...claims,
      userType: UserType.CASHIER,
      cashierType: CashierType.SENDING,
    });
    expect(await (await get('/options')).json()).toEqual({ branches: [], locations: [] });
    expect(mocks.options).not.toHaveBeenCalled();
    expect(await (await get(`/cashiers${date}`)).json()).toEqual([]);
    const report = await get(`${date}&cashierUserId=ama`);
    expect((await report.json()).filters.cashierUserId).toBe('user-1');
  });

  test('rejects users without the report or accounting grant', async () => {
    mocks.refresh.mockResolvedValue({ ...refreshRow, permissionsSnapshot: [] });
    expect((await get('/options')).status).toBe(403);
    expect((await get(`/cashiers${date}`)).status).toBe(403);
  });
});

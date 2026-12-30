import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { Elysia } from 'elysia';
import * as authRepository from '@/server/features/auth/repository';
import * as jwt from '@/server/utils/jwt';
import * as service from './service';
import * as options from './options';
import { operationRoutes } from './routes';

const claims = {
  sub: 'staff',
  sid: 's',
  companyId: 'company',
  branchId: 'b',
  email: 'staff@example.test',
  iat: 0,
  exp: 0,
};
const session = {
  id: 's',
  userId: 'staff',
  deviceId: null,
  userAgent: null,
  ip: null,
  activeBranchId: null,
  activeLocationId: null,
  tokenHash: 'hash',
  expiresAt: new Date(Date.now() + 60000),
  createdAt: new Date(),
  revokedAt: null,
  replacedByHash: null,
  permissionsSnapshot: ['CanViewReportParcelsRegister'],
};
function mockDependencies() {
  return {
    verify: spyOn(jwt, 'verifyAccessToken').mockResolvedValue(claims),
    refresh: spyOn(authRepository, 'findRefreshTokenByIdRepo').mockResolvedValue(session),
    load: spyOn(service, 'loadOperations').mockResolvedValue({
      kind: 'branch-stock',
      periods: [],
      items: [],
      pageSize: 1000,
      generatedAt: '',
    }),
    options: spyOn(options, 'operationOptions').mockResolvedValue({
      cashiers: [],
      branches: [],
      locations: [],
      offices: [],
      departments: [],
    }),
  };
}
let mocks: ReturnType<typeof mockDependencies>;
beforeEach(() => {
  mocks = mockDependencies();
});
afterEach(() => {
  for (const mock of Object.values(mocks)) mock.mockRestore();
});
const app = new Elysia()
  .onError(({ error, set }) => {
    if ('status' in error && typeof error.status === 'number') set.status = error.status;
    return 'Request failed';
  })
  .group('/v1/reports', (router) => router.use(operationRoutes));
const request = (path: string) =>
  app.handle(
    new Request('http://localhost/v1/reports/' + path, {
      headers: { authorization: 'Bearer test' },
    }),
  );
const range = '?from=2026-01-01&to=2026-12-31';

describe('operations report routes', () => {
  test('transit options and reports require the matching direction grant', async () => {
    for (const [allowed, denied, side] of [
      ['in', 'out', 'Incoming'],
      ['out', 'in', 'Outgoing'],
    ] as const) {
      mocks.refresh.mockResolvedValue({
        ...session,
        permissionsSnapshot: ['CanViewReportParcelsInTransit' + side],
      });
      for (const suffix of [
        '/options',
        '?to=2026-11-30',
        range + '&otherBranchId=b&waitingOnly=false&page=1',
      ]) {
        expect((await request('in-transit-' + allowed + suffix)).status).toBe(200);
        expect((await request('in-transit-' + denied + suffix)).status).toBe(403);
      }
      expect((await request('in-transit-' + allowed + range + '&page=0')).status).toBe(422);
    }
  });
  test('report and option grants are independent', async () => {
    for (const suffix of ['/options', range]) {
      expect((await request('shift-sales' + suffix)).status).toBe(403);
      expect((await request('branch-stock' + suffix)).status).toBe(200);
    }
    mocks.refresh.mockResolvedValue({
      ...session,
      permissionsSnapshot: ['CanViewReportCashierShifts'],
    });
    for (const suffix of ['/options', range]) {
      expect((await request('branch-stock' + suffix)).status).toBe(403);
      expect((await request('shift-sales' + suffix)).status).toBe(200);
    }
    expect(mocks.load).toHaveBeenCalledTimes(2);
    expect(mocks.options).toHaveBeenCalledTimes(2);
  });
  test('stock accepts status zero and rejects unknown or fractional values', async () => {
    expect(
      (await request('branch-stock?to=2026-11-30&byStatus=true&status=0&waitingOnly=false')).status,
    ).toBe(200);
    expect(mocks.load.mock.calls[0]?.[2]).toMatchObject({
      status: 0,
      byStatus: true,
      waitingOnly: false,
    });
    for (const status of ['-1', '21', '1.5', 'bad'])
      expect((await request('branch-stock' + range + '&status=' + status)).status).toBe(422);
    expect(mocks.load).toHaveBeenCalledTimes(1);
  });
  test('validates detail batch and converts booleans before querying stock', async () => {
    expect(
      (await request('branch-stock' + range + '&monthly=true&waitingOnly=false&page=2')).status,
    ).toBe(200);
    expect(mocks.load.mock.calls[0]?.[2]).toMatchObject({
      monthly: true,
      waitingOnly: false,
      page: 2,
    });
    expect((await request('branch-stock' + range + '&page=0')).status).toBe(422);
    expect(mocks.load).toHaveBeenCalledTimes(1);
  });
});

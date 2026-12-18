import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { Elysia } from 'elysia';
import * as authRepository from '@/server/features/auth/repository';
import * as jwt from '@/server/utils/jwt';
import { CashierType } from '@/db/schemas/enums';
import { PermissionKeys } from '@/shared/permissions/constants';
import { hasRequiredPermissionForPath } from '@/shared/permissions/path-access';
import { cashiersRoutes } from '../routes';
import * as repository from './repository';

const app = new Elysia()
  .onError(({ error, set }) => {
    if ('status' in error && typeof error.status === 'number') set.status = error.status;
    return { message: 'Request failed' };
  })
  .group('/v1/cashiers', (router) => router.use(cashiersRoutes));

const restores: Array<() => void> = [];
function mockDependencies(permissions: string[], cashierType: number | null = CashierType.SENDING) {
  const verify = spyOn(jwt, 'verifyAccessToken').mockResolvedValue({
    sub: 'me',
    sid: 'session',
    email: 'me@example.test',
    companyId: 'company',
    branchId: 'branch',
    cashierType,
    iat: 0,
    exp: 0,
  });
  const session = spyOn(authRepository, 'findRefreshTokenByIdRepo').mockResolvedValue({
    id: 'session',
    userId: 'me',
    deviceId: null,
    activeBranchId: null,
    activeLocationId: null,
    tokenHash: 'test',
    expiresAt: new Date(Date.now() + 60000),
    createdAt: new Date(),
    revokedAt: null,
    replacedByHash: null,
    userAgent: null,
    ip: null,
    permissionsSnapshot: permissions,
  });
  const payments = spyOn(repository, 'listMyDailySales').mockResolvedValue([]);
  const credits = spyOn(repository, 'listMyParcelCredits').mockResolvedValue([]);
  for (const mock of [verify, session, payments, credits]) restores.push(() => mock.mockRestore());
  return { payments, credits };
}

afterEach(() => {
  for (const restore of restores.splice(0)) restore();
});

function request(query: string, signedIn = true) {
  return app.handle(
    new Request('http://localhost/v1/cashiers/my-daily-sales?' + query, {
      headers: signedIn ? { authorization: 'Bearer test' } : {},
    }),
  );
}

describe('my daily sales route', () => {
  const date = 'date=2026-12-18';
  test('unauthenticated or unauthorized requests cannot read data', async () => {
    const mocks = mockDependencies([PermissionKeys.CanReadAccounting]);
    expect((await request(date, false)).status).toBe(401);
    expect((await request(date)).status).toBe(403);
    expect(mocks.payments).not.toHaveBeenCalled();
    expect(mocks.credits).not.toHaveBeenCalled();
  });

  test('a report permission alone does not make a user a cashier', async () => {
    const mocks = mockDependencies([PermissionKeys.CanViewReportCashierShifts], null);
    expect((await request(date)).status).toBe(403);
    expect(mocks.payments).not.toHaveBeenCalled();
  });

  test('cashier and branch come solely from authentication even for accounts users', async () => {
    const mocks = mockDependencies([
      PermissionKeys.CanReadAccounting,
      PermissionKeys.CanReadCashierSessions,
    ]);
    const response = await request(
      date + '&cashierUserId=other&branchId=another&companyId=elsewhere',
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    for (const mock of [mocks.payments, mocks.credits]) {
      expect(mock.mock.calls[0]?.[0]).toEqual({
        cashierId: 'me',
        companyId: 'company',
        branchId: 'branch',
        start: new Date('2026-12-18T00:00:00Z'),
        until: new Date('2026-12-19T00:00:00Z'),
      });
    }
  });

  test('invalid dates never query the database', async () => {
    const mocks = mockDependencies([PermissionKeys.CanReadCashierSessions]);
    for (const query of ['', 'date=invalid', 'date=2026-02-30']) {
      expect([400, 422]).toContain((await request(query)).status);
    }
    expect(mocks.payments).not.toHaveBeenCalled();
  });

  test('web allows session or shift permission without opening the broader report', () => {
    const url = '/cashier/my-daily-sales';
    expect(hasRequiredPermissionForPath(url, [PermissionKeys.CanReadCashierSessions])).toBe(true);
    expect(hasRequiredPermissionForPath(url, [PermissionKeys.CanViewReportCashierShifts])).toBe(
      true,
    );
    expect(hasRequiredPermissionForPath(url, [PermissionKeys.CanReadAccounting])).toBe(false);
    expect(
      hasRequiredPermissionForPath('/reports/cashier/shifts', [
        PermissionKeys.CanReadCashierSessions,
      ]),
    ).toBe(false);
  });
});

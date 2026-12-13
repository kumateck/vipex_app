import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { Elysia } from 'elysia';
import { db, closeSql } from '@/db/config';
import { auditLogs, rolePermissions, roles, users } from '@/db/schemas';
import { auditRoutes } from '@/server/features/audit/routes';
import { auditReportRoutes } from '@/server/features/reporting/audit';
import { errorHandler } from '@/server/middlewares/error-handler';
import { signAccessToken } from '@/server/utils/jwt';
import { PermissionKeys } from '@/shared/permissions/constants';
import { createIsolatedSchemaFixture } from '../utils/isolated-schema-fixture';

const reportPermissions = {
  user: PermissionKeys.CanViewReportAuditUser,
  module: PermissionKeys.CanViewReportAuditModule,
  entity: PermissionKeys.CanViewReportAuditEntity,
  suspicious: PermissionKeys.CanViewReportAuditSuspicious,
  deleted: PermissionKeys.CanViewReportAuditDeleted,
  roles: PermissionKeys.CanViewReportAuditRoles,
};
const app = new Elysia()
  .use(errorHandler)
  .group('/v1/audit', (group) => group.use(auditRoutes))
  .group('/v1/reports', (group) => group.use(auditReportRoutes));

function request(report: keyof typeof reportPermissions, query = '', token?: string) {
  return app.handle(
    new Request(`http://localhost/v1/reports/audit/${report}${query}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    }),
  );
}

test('all audit report routes require authentication', async () => {
  for (const report of Object.keys(reportPermissions) as (keyof typeof reportPermissions)[]) {
    expect((await request(report)).status).toBe(401);
  }
});

describe.skipIf(process.env.AUDIT_REPORTS_TEST !== '1')('audit reports with PostgreSQL', () => {
  let fixture: Awaited<ReturnType<typeof createIsolatedSchemaFixture>>;
  let token: string;

  beforeAll(async () => {
    fixture = await createIsolatedSchemaFixture('vipex_audit_reports_test');
    const grants = {
      auditor: [PermissionKeys.CanListAuditLogs, ...Object.values(reportPermissions)],
      'logs-only': [PermissionKeys.CanListAuditLogs],
      'report-only': [PermissionKeys.CanViewReportAuditDeleted],
      'user-report': [PermissionKeys.CanListAuditLogs, PermissionKeys.CanViewReportAuditUser],
    };
    await db.insert(users).values(
      Object.keys(grants).map((id) => ({
        id,
        fullname: id,
        email: `${id}@example.test`,
        telephone: '0240000000',
        companyId: 'company',
        branchId: 'accra',
        roleId: id,
        createdBy: 'test',
      })),
    );
    await db
      .insert(rolePermissions)
      .values(
        Object.entries(grants).flatMap(([roleId, permissions]) =>
          permissions.map((permission) => ({ roleId, companyId: 'company', permission })),
        ),
      );

    await db
      .insert(roles)
      .values({ id: 'role-1', companyId: 'company', name: 'Supervisor', createdBy: 'auditor' });
    const parcelEvent = {
      companyId: 'company',
      actorUserId: 'auditor',
      entityId: 'parcel-1',
      entityType: 'parcel',
      createdAt: new Date('2026-10-22T10:00:00Z'),
    };
    const deletedEvent = {
      ...parcelEvent,
      id: 'deleted',
      action: 'PARCEL_SOFT_DELETED',
      metadata: { reason: 'Duplicate booking' },
    };
    await db.insert(auditLogs).values([
      deletedEvent,
      { ...deletedEvent, id: 'foreign', companyId: 'foreign-company' },
      { ...deletedEvent, id: 'other-entity', entityType: 'booking' },
      { ...parcelEvent, id: 'ordinary', action: 'PARCEL_UPDATED', actorUserId: 'logs-only' },
      {
        ...parcelEvent,
        id: 'override',
        entityId: 'parcel.legacy',
        action: 'PARCEL_UPDATED',
        message: 'Manual override of payment',
      },
      {
        ...parcelEvent,
        id: 'role-change',
        entityId: 'role-1',
        entityType: 'role',
        action: 'ROLE_PERMISSIONS_UPDATED',
        actorUserId: null,
      },
      {
        ...parcelEvent,
        id: 'older',
        action: 'PARCEL_CREATED',
        createdAt: new Date('2026-10-22T09:59:59Z'),
      },
    ]);
    token = await signAccessToken({ sub: 'auditor' });
  });

  afterAll(async () => {
    await fixture?.cleanup();
    await closeSql();
  });

  test('requires both raw audit-log access and the report-specific grant', async () => {
    for (const user of ['logs-only', 'report-only']) {
      const userToken = await signAccessToken({ sub: user });
      expect((await request('deleted', '', userToken)).status).toBe(403);
    }
    const userReportToken = await signAccessToken({ sub: 'user-report' });
    expect((await request('user', '', userReportToken)).status).toBe(200);
    expect((await request('deleted', '', userReportToken)).status).toBe(403);
  });

  test('filters by actor, module, entity and inclusive timestamps, with reproducible pagination', async () => {
    const first = await request(
      'user',
      '?actorUserId=auditor&companyId=foreign-company&pageSize=1&from=2026-10-22T11:00:00%2B01:00&to=2026-10-22T10:00:00Z',
      token,
    );
    expect(first.status).toBe(200);
    expect(first.headers.get('cache-control')).toBe('private, no-store');
    expect(await first.json()).toMatchObject({
      data: [{ id: 'override', actorUserName: 'auditor', createdAt: '2026-10-22T10:00:00.000Z' }],
      meta: { totalRecords: 3, page: 1, pageSize: 1, hasNextPage: true },
    });

    const second = await request('module', '?entityType=parcel&page=2&pageSize=2', token);
    expect(await second.json()).toMatchObject({
      data: [{ id: 'deleted' }, { id: 'older' }],
      meta: { totalRecords: 4, page: 2, totalPages: 2 },
    });
    const entity = await request('entity', '?entityType=parcel&entityId=parcel.legacy', token);
    expect(await entity.json()).toMatchObject({ data: [{ id: 'override' }] });
  });

  test('applies report rules before pagination and combines signal and search independently', async () => {
    const suspicious = await request('suspicious', '?pageSize=2', token);
    expect(await suspicious.json()).toMatchObject({
      data: [{ id: 'override' }, { id: 'other-entity' }],
      meta: { totalRecords: 3, hasNextPage: true },
    });
    const signal = await request('suspicious', '?signal=override&search=payment', token);
    expect(await signal.json()).toMatchObject({ data: [{ id: 'override' }] });
    const deleted = await request('deleted', '?entityType=booking&action=PARCEL_UPDATED', token);
    expect(await deleted.json()).toMatchObject({
      data: [{ id: 'deleted', metadata: { reason: 'Duplicate booking' } }],
      meta: { totalRecords: 1 },
    });
    const roles = await request('roles', '?entityType=parcel', token);
    expect(await roles.json()).toMatchObject({
      data: [{ id: 'role-change', actorUserId: null, entityLabel: 'Supervisor' }],
    });
  });

  test('rejects invalid or reversed bounds and returns empty pages with matching counts', async () => {
    for (const query of [
      '?page=1.5',
      '?pageSize=101',
      '?from=2026-10-22T10:00:00',
      '?from=2026-10-22T11:00:00Z&to=2026-10-22T10:00:00Z',
      '?signal=other',
    ]) {
      expect((await request('suspicious', query, token)).status).toBe(400);
    }
    const empty = await request('deleted', '?page=2', token);
    expect(await empty.json()).toMatchObject({
      data: [],
      meta: { totalRecords: 1, page: 2, totalPages: 1, hasNextPage: false },
    });
  });

  test('preserves the existing company audit analytics response', async () => {
    const response = await app.handle(
      new Request('http://localhost/v1/audit/analytics', {
        headers: { Authorization: `Bearer ${token}` },
      }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      totalEvents: 6,
      suspiciousActions: 1,
      deletedActions: 2,
      rolePermissionChanges: 1,
    });
  });
});

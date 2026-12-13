import { auditRecordLabel } from '../report-utils';
import { describe, expect, test } from 'bun:test';
import type { EntityAuditLog } from '../api';
import {
  AUDIT_ENTITY_MODULE_OPTIONS,
  mapRiskFlag,
  readPermissionCount,
} from './audit-report-options';
import { mapDeletedAuditRows, paymentDeleteStatus } from './deleted-parcel-audit';

const log = (over: Partial<EntityAuditLog>): EntityAuditLog => ({
  id: 'l1',
  companyId: 'c1',
  entityType: 'parcel',
  action: 'UPDATE',
  createdAt: '2026-12-01T10:00:00.000Z',
  ...over,
});

describe('audit report utils', () => {
  test('uses the snapshot, then a resolved label, without exposing missing entity keys', () => {
    expect(auditRecordLabel(log({ metadata: { bookingCode: 'BK123' }, entityLabel: 'New' }))).toBe(
      'BK123',
    );
    expect(auditRecordLabel(log({ entityType: 'role', entityLabel: 'Supervisor' }))).toBe(
      'Supervisor',
    );
    expect(auditRecordLabel(log({ entityId: 'internal' }))).toBe('-');
  });

  test('risk flag follows action and message keywords', () => {
    expect(mapRiskFlag(log({ action: 'PRICE_OVERRIDE' }))).toBe('Override');
    expect(mapRiskFlag(log({ message: 'Login failed' }))).toBe('Failed');
    expect(mapRiskFlag(log({}))).toBe('General');
  });

  test('permission count reads metadata safely', () => {
    expect(readPermissionCount({ permissionCount: 7 })).toBe(7);
    expect(readPermissionCount(null)).toBe(0);
  });

  test('entity report omits the Audit module', () => {
    expect(AUDIT_ENTITY_MODULE_OPTIONS.some((option) => option.value === 'audit')).toBe(false);
  });

  test('deleted parcel rows read booking, reason and payment voids', () => {
    const [row] = mapDeletedAuditRows([
      log({
        metadata: {
          bookingCode: 'B1',
          reason: 'Duplicate',
          paymentSummary: { totalPayments: 2, totalVoidedPayments: 2, allPaymentsVoided: true },
        },
      }),
    ]);
    expect(row?.bookingCode).toBe('B1');
    expect(row && paymentDeleteStatus(row)).toBe('2/2 voided (all)');
    const [empty] = mapDeletedAuditRows([log({ metadata: null })]);
    expect(empty && paymentDeleteStatus(empty)).toBe('No linked payment');
  });
});

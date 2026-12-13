import { describe, expect, test } from 'bun:test';
import { auditGroups } from './audit-evidence-groups';
import { PermissionKeys } from '@/shared/permissions/constants';
import { hasRequiredPermissionForPath } from '@/shared/permissions/path-access';
import {
  auditCellLines,
  auditColumnLabel,
  auditTotals,
  formatAuditCell,
} from './audit-evidence-format';
import { AUDIT_EVIDENCE_REPORTS, allowedAuditEvidenceReports } from './audit-evidence-reports';

describe('audit evidence formatting', () => {
  test('labels API fields in words, with amounts in cedis', () => {
    expect(auditColumnLabel('openingDebitPsw')).toBe('Opening debit (GHS)');
    expect(auditColumnLabel('expectedMtnPsw')).toBe('Expected MTN (GHS)');
  });

  test('formats pesewas, flags and blanks', () => {
    expect(formatAuditCell('debitPsw', 123450)).toBe('1,234.50');
    expect(formatAuditCell('debitPsw', -500)).toBe('-5.00');
    expect(formatAuditCell('sourceType', 3)).toBe('3');
    expect(formatAuditCell('approved', true)).toBe('Yes');
    expect(formatAuditCell('memo', null)).toBe('-');
    expect(formatAuditCell('memo', '')).toBe('-');
  });

  test('uses readable groups in every evidence register and ignores internal fields', () => {
    for (const { key } of AUDIT_EVIDENCE_REPORTS) {
      const groups = auditGroups[key];
      expect(groups.length).toBeLessThanOrEqual(9);
      const keys = groups.flatMap((group) => Object.keys(group.fields));
      expect(keys.some((field) => /Id$|^id$|^voidedBy$/.test(field))).toBe(false);
    }
    const row = {
      parcelId: 'internal',
      bookingCode: 'BK-1',
      sourceBranchName: 'Accra',
      destinationBranchId: 'internal',
      status: 6,
      bookedByUserId: 'internal',
      bookedByName: 'Staff Member',
    };
    const lines = auditGroups['parcel-lifecycle'].flatMap((group) =>
      auditCellLines('parcel-lifecycle', group, row),
    );
    expect(lines).toEqual(['Booking: BK-1', 'From: Accra', 'Delivered by Office', 'Staff Member']);
  });

  test('keeps full period totals', () => {
    expect(auditTotals({ totalRecords: 2, debitPsw: 300 })).toEqual([
      { label: 'Records', value: '2' },
      { label: 'Debit (GHS)', value: '3.00' },
    ]);
  });
});

describe('audit evidence access', () => {
  test('lists only the reports the user holds the permission for', () => {
    const reports = allowedAuditEvidenceReports([PermissionKeys.CanViewAuditCashEvidence]);
    expect(reports.map((report) => report.key)).toEqual(['cash-confirmations']);
    expect(AUDIT_EVIDENCE_REPORTS).toHaveLength(10);
  });

  test('any one evidence permission opens the page', () => {
    expect(
      hasRequiredPermissionForPath('/reports/audit/evidence', [
        PermissionKeys.CanViewAuditParcelExceptions,
      ]),
    ).toBe(true);
    expect(
      hasRequiredPermissionForPath('/reports/audit/evidence', [
        PermissionKeys.CanViewReportAuditUser,
      ]),
    ).toBe(false);
  });
});

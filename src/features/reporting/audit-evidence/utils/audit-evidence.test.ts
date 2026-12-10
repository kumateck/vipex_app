import { describe, expect, test } from 'bun:test';
import type { AuditEvidenceRow } from '../types/audit-evidence.types';
import { PermissionKeys } from '@/shared/permissions/constants';
import { hasRequiredPermissionForPath } from '@/shared/permissions/path-access';
import {
  auditColumnKeys,
  auditColumnLabel,
  auditSection,
  auditTotals,
  formatAuditCell,
} from './audit-evidence-format';
import { AUDIT_EVIDENCE_REPORTS, allowedAuditEvidenceReports } from './audit-evidence-reports';

describe('audit evidence formatting', () => {
  test('labels API fields in words, with amounts in cedis', () => {
    expect(auditColumnLabel('openingDebitPsw')).toBe('Opening debit (GHS)');
    expect(auditColumnLabel('cashierUserId')).toBe('Cashier user ID');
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

  test('keeps API column order across rows and builds totals and a print section', () => {
    const rows: AuditEvidenceRow[] = [
      { a: 1, debitPsw: 100 },
      { a: 2, debitPsw: 200, memo: 'late' },
    ];
    expect(auditColumnKeys(rows)).toEqual(['a', 'debitPsw', 'memo']);
    expect(auditTotals({ totalRecords: 2, debitPsw: 300 })).toEqual([
      { label: 'Records', value: '2' },
      { label: 'Debit (GHS)', value: '3.00' },
    ]);
    expect(auditSection('Lines', rows).rows[0]).toEqual(['1', '1.00', '-']);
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

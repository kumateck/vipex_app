import { describe, expect, it } from 'bun:test';
import {
  SESSION_STATUS,
  SETTLEMENT_STATUS,
  formatMoneyPsw,
  sessionVariancePsw,
  statusOf,
} from '../utils/reconciliation-format';
import {
  EMPTY_SESSION,
  EMPTY_SETTLEMENT,
  sessionFormSchema,
  settlementFormSchema,
  toSessionPayload,
  toSettlementPayload,
} from '../utils/reconciliation-forms';

const issues = (r: { error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((r.error?.issues ?? []).map((i) => [i.path.join('.'), i.message]));

describe('reconciliation labels and money', () => {
  it('keeps the status labels and "Status N" for unknown codes', () => {
    expect(statusOf(SESSION_STATUS, 2).label).toBe('Posted');
    expect(statusOf(SETTLEMENT_STATUS, 2).label).toBe('Rejected');
    expect(statusOf(SESSION_STATUS, 7).label).toBe('Status 7');
  });

  it('formats pesewas and the session variance', () => {
    expect(formatMoneyPsw(125050)).toContain('1,250.50');
    expect(sessionVariancePsw({ overagePsw: 0, shortagePsw: 500 })).toBe(-500);
  });
});

describe('session form', () => {
  it('requires branch and date, and amounts that are valid and not negative', () => {
    expect(
      issues(sessionFormSchema.safeParse({ ...EMPTY_SESSION, expectedCashCedis: '-1' })),
    ).toEqual({
      branchId: 'Select a branch',
      confirmationDate: 'Select confirmation date and time',
      expectedCashCedis: 'Expected cash must be a valid non-negative number',
    });
  });

  it('sends the same body as before (blank amounts are 0, blank notes null)', () => {
    const date = new Date('2026-11-12T17:30:00Z');
    const values = {
      ...EMPTY_SESSION,
      branchId: 'br1',
      confirmationDate: date,
      expectedCashCedis: '120.50',
    };
    expect(sessionFormSchema.safeParse(values).success).toBe(true);
    expect(toSessionPayload(values)).toEqual({
      branchId: 'br1',
      confirmationDate: '2026-11-12T17:30:00.000Z',
      expectedCashCedis: 120.5,
      countedCashCedis: 0,
      notes: null,
    });
  });
});

describe('bank settlement form', () => {
  it('rejects negative or non-numeric pesewas', () => {
    const r = settlementFormSchema.safeParse({
      ...EMPTY_SETTLEMENT,
      branchId: 'br1',
      settlementDate: new Date(),
      expectedAmountPsw: 'abc',
      bankedAmountPsw: '-5',
    });
    expect(issues(r)).toEqual({
      expectedAmountPsw: 'Expected amount must be a valid non-negative PSW value',
      bankedAmountPsw: 'Banked amount must be a valid non-negative PSW value',
    });
  });

  it('sends pesewas as numbers and blank optional text as null', () => {
    const date = new Date('2026-11-12T09:00:00Z');
    expect(
      toSettlementPayload({
        ...EMPTY_SETTLEMENT,
        branchId: 'br1',
        settlementDate: date,
        settlementNo: ' ',
        bankReference: 'GCB-77',
        expectedAmountPsw: '500000',
        bankedAmountPsw: '499500',
      }),
    ).toEqual({
      branchId: 'br1',
      settlementDate: '2026-11-12T09:00:00.000Z',
      settlementNo: null,
      bankReference: 'GCB-77',
      expectedAmountPsw: 500000,
      bankedAmountPsw: 499500,
      notes: null,
    });
  });
});

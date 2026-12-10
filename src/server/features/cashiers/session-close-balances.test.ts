import { describe, expect, test } from 'bun:test';
import { sessionCloseBalances } from './session-close-balances';

describe('session close balances', () => {
  test('expected is opening plus cash taken; variance is counted minus expected', () => {
    expect(
      sessionCloseBalances({
        openingBalancePsw: 5_000,
        cashReceiptsPsw: 20_000,
        countedClosingPsw: 25_000,
      }),
    ).toEqual({ expectedClosingBalancePsw: 25_000, variancePsw: 0 });
  });

  test('a short drawer gives a negative variance, an over drawer a positive one', () => {
    const base = { openingBalancePsw: 1_000, cashReceiptsPsw: 9_000 };
    expect(sessionCloseBalances({ ...base, countedClosingPsw: 9_500 }).variancePsw).toBe(-500);
    expect(sessionCloseBalances({ ...base, countedClosingPsw: 10_200 }).variancePsw).toBe(200);
  });

  test('a missing opening balance counts as zero', () => {
    expect(
      sessionCloseBalances({
        openingBalancePsw: null,
        cashReceiptsPsw: 3_000,
        countedClosingPsw: 3_000,
      }),
    ).toEqual({ expectedClosingBalancePsw: 3_000, variancePsw: 0 });
  });

  test('without a counted balance the variance stays empty', () => {
    expect(
      sessionCloseBalances({
        openingBalancePsw: 1_000,
        cashReceiptsPsw: 2_000,
        countedClosingPsw: null,
      }),
    ).toEqual({ expectedClosingBalancePsw: 3_000, variancePsw: null });
  });
});

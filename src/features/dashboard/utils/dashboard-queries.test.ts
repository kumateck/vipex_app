import { describe, expect, it, mock } from 'bun:test';
import { combineDashboardQueries, gated, toDateTimeRange } from './dashboard-queries';
import { branchLeaderboardRows, topBranchesByProfit } from './top-branches';

describe('combineDashboardQueries', () => {
  it('is loading while any query fetches and has no error when none failed', () => {
    const state = combineDashboardQueries([
      { isFetching: false, refetch: () => undefined },
      { isFetching: true, refetch: () => undefined },
    ]);
    expect(state.loading).toBe(true);
    expect(state.error).toBeUndefined();
  });

  it('returns the first error and refetches only the failed queries', () => {
    const ok = mock(() => undefined);
    const failed = mock(() => undefined);
    const state = combineDashboardQueries([
      { isFetching: false, refetch: ok },
      { isFetching: false, error: { status: 500 }, refetch: failed },
    ]);
    expect(state.error).toEqual({ status: 500 });
    state.retry();
    expect(failed).toHaveBeenCalledTimes(1);
    expect(ok).not.toHaveBeenCalled();
  });
});

describe('dashboard helpers', () => {
  it('hides figures the user may not see', () => {
    expect(gated(true, 12)).toBe(12);
    expect(gated(false, 'GH₵ 1.00')).toBe('-');
  });

  it('covers whole days for date-time endpoints', () => {
    expect(toDateTimeRange('2026-12-01', '2026-12-02')).toEqual({
      from: '2026-12-01T00:00:00.000',
      to: '2026-12-02T23:59:59.999',
    });
  });

  it('ranks the five most profitable branches', () => {
    const rows = [1, 7, 3, 9, 5, 2].map((n) => ({ branchName: `B${n}`, netProfitPsw: n * 100 }));
    const top = topBranchesByProfit(rows);
    expect(top.map((row) => row.branchName)).toEqual(['B9', 'B7', 'B5', 'B3', 'B2']);
    expect(branchLeaderboardRows(top)[0]?.label).toBe('1. B9');
    expect(rows[0]?.branchName).toBe('B1');
  });
});

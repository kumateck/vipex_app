import { formatMoneyPsw } from './formatters';

interface BranchProfitRow {
  branchName: string;
  netProfitPsw: number;
}

/** The five most profitable branches, highest net profit first. */
export function topBranchesByProfit<T extends BranchProfitRow>(rows: readonly T[] | undefined) {
  return [...(rows ?? [])].sort((a, b) => b.netProfitPsw - a.netProfitPsw).slice(0, 5);
}

/** Leaderboard lines: "1. Branch name" and the net profit. */
export function branchLeaderboardRows(rows: readonly BranchProfitRow[]) {
  return rows.map((row, index) => ({
    label: `${index + 1}. ${row.branchName}`,
    value: formatMoneyPsw(row.netProfitPsw),
  }));
}

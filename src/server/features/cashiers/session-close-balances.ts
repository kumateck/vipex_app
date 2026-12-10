/**
 * Drawer balances recorded when a cashier session closes.
 * Expected = opening balance + cash taken during the session.
 * Variance = counted closing balance - expected (negative is a shortage, positive an overage).
 * Without a counted balance there is nothing to compare, so the variance stays empty.
 */
export function sessionCloseBalances(input: {
  openingBalancePsw: number | null | undefined;
  cashReceiptsPsw: number;
  countedClosingPsw: number | null;
}) {
  const expectedClosingBalancePsw = Number(input.openingBalancePsw ?? 0) + input.cashReceiptsPsw;
  const variancePsw =
    input.countedClosingPsw == null ? null : input.countedClosingPsw - expectedClosingBalancePsw;
  return { expectedClosingBalancePsw, variancePsw };
}

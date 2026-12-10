export function formatHandoverMoney(amountPsw: number | null | undefined) {
  return amountPsw == null ? '-' : `GHS ${(amountPsw / 100).toFixed(2)}`;
}

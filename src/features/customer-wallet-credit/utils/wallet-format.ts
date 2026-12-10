/** Pesewas as Ghana cedis, for example "GH₵12.50". */
export function formatMoneyPsw(amountPsw: number) {
  return new Intl.NumberFormat('en-GH', {
    style: 'currency',
    currency: 'GHS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amountPsw / 100);
}

/** "BLOCK_RECOMMENDED" → "BLOCK RECOMMENDED", as the screens always showed it. */
export function approvalSignalLabel(status: string) {
  return status.replaceAll('_', ' ');
}

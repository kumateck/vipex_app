import { listTrialBalance } from './ledger.repository';
import type { EvidenceScope } from './scope';

export const trialBalanceColumns = [
  'accountId',
  'accountCode',
  'accountName',
  'accountClass',
  'openingDebitPsw',
  'openingCreditPsw',
  'periodDebitPsw',
  'periodCreditPsw',
  'closingDebitPsw',
  'closingCreditPsw',
] as const;

export async function getTrialBalanceEvidence(scope: EvidenceScope) {
  const accounts = await listTrialBalance(scope);
  const totals = {
    openingDebitPsw: 0,
    openingCreditPsw: 0,
    periodDebitPsw: 0,
    periodCreditPsw: 0,
    closingDebitPsw: 0,
    closingCreditPsw: 0,
  };

  const rows = accounts.map(
    ({ openingNetDebitPsw, periodDebitPsw, periodCreditPsw, ...account }) => {
      const closingNetDebitPsw = openingNetDebitPsw + periodDebitPsw - periodCreditPsw;
      const openingDebitPsw = Math.max(openingNetDebitPsw, 0);
      const openingCreditPsw = Math.max(-openingNetDebitPsw, 0);
      const closingDebitPsw = Math.max(closingNetDebitPsw, 0);
      const closingCreditPsw = Math.max(-closingNetDebitPsw, 0);

      totals.openingDebitPsw += openingDebitPsw;
      totals.openingCreditPsw += openingCreditPsw;
      totals.periodDebitPsw += periodDebitPsw;
      totals.periodCreditPsw += periodCreditPsw;
      totals.closingDebitPsw += closingDebitPsw;
      totals.closingCreditPsw += closingCreditPsw;

      return {
        ...account,
        openingDebitPsw,
        openingCreditPsw,
        periodDebitPsw,
        periodCreditPsw,
        closingDebitPsw,
        closingCreditPsw,
      };
    },
  );

  return {
    data: rows,
    totals: {
      ...totals,
      openingDifferencePsw: totals.openingDebitPsw - totals.openingCreditPsw,
      periodDifferencePsw: totals.periodDebitPsw - totals.periodCreditPsw,
      closingDifferencePsw: totals.closingDebitPsw - totals.closingCreditPsw,
    },
  };
}

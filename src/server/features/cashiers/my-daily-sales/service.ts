import type { AuthUser } from '@/server/plugins/auth';
import {
  personalPaymentMethodLabel,
  type DailySale,
  type MyDailySalesReport,
  type PersonalTakingsByMethod,
} from '@/shared/reporting';
import { listMyDailySales, listMyParcelCredits } from './repository';
import { myDailySalesScope } from './scope';

export async function getMyDailySales(user: AuthUser, date: string): Promise<MyDailySalesReport> {
  const scope = myDailySalesScope(user, date);
  const [rows, credits] = await Promise.all([listMyDailySales(scope), listMyParcelCredits(scope)]);
  const totals = { creditPsw: 0, posted: 0, voided: 0, grossPsw: 0, taxPsw: 0, netPsw: 0 };
  const methods = new Map<number, PersonalTakingsByMethod>();

  const transactions: DailySale[] = rows.map(({ receivedAt, ...row }) => {
    if (row.voidedAt) {
      totals.voided++;
    } else {
      totals.posted++;
      totals.grossPsw += row.grossAmountPsw;
      totals.taxPsw += row.taxTotalPsw;
      totals.netPsw += row.netAmountPsw;
      const method = methods.get(row.method) ?? {
        method: row.method,
        label: personalPaymentMethodLabel(row.method),
        payments: 0,
        grossPsw: 0,
      };
      method.payments++;
      method.grossPsw += row.grossAmountPsw;
      methods.set(row.method, method);
    }
    return {
      ...row,
      kind: 'payment',
      occurredAt: receivedAt.toISOString(),
      voidedAt: row.voidedAt?.toISOString() ?? null,
    };
  });

  for (const { createdAt, ...credit } of credits) {
    totals.creditPsw += credit.grossAmountPsw;
    transactions.push({
      ...credit,
      kind: 'credit',
      occurredAt: createdAt.toISOString(),
      receiptNo: null,
      voidedAt: null,
    });
  }
  transactions.sort((a, b) => a.occurredAt.localeCompare(b.occurredAt) || a.id.localeCompare(b.id));
  return {
    date,
    generatedAt: new Date().toISOString(),
    transactions,
    totals,
    byMethod: [...methods.values()].sort((a, b) => a.method - b.method),
  };
}

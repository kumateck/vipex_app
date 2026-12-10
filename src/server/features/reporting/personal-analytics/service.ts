import { personalPaymentMethodLabel, type PersonalAnalyticsReport } from '@/shared/reporting';
import {
  getPersonalWorkCounts,
  listPersonalTakings,
  type PersonalTakingsRow,
  type PersonalWorkCounts,
} from './repository';
import type { PersonalAnalyticsScope } from './scope';

const num = (value: number | string | null | undefined) => Number(value ?? 0);

/** Builds the report from the raw counts and takings rows. */
export function buildPersonalAnalyticsReport(
  scope: Pick<PersonalAnalyticsScope, 'from' | 'to'>,
  counts: PersonalWorkCounts,
  takings: PersonalTakingsRow[],
  now = new Date(),
): PersonalAnalyticsReport {
  const byMethod = takings.map((row) => ({
    method: num(row.method),
    label: personalPaymentMethodLabel(num(row.method)),
    payments: num(row.payments),
    grossPsw: num(row.grossPsw),
  }));
  const sum = (key: 'netPsw' | 'taxPsw') =>
    takings.reduce((total, row) => total + num(row[key]), 0);
  return {
    filters: { from: scope.from, to: scope.to },
    generatedAt: now.toISOString(),
    parcels: {
      booked: num(counts.parcelsBooked),
      received: num(counts.parcelsReceived),
      handedOver: num(counts.parcelsHandedOver),
    },
    takings: {
      payments: byMethod.reduce((total, row) => total + row.payments, 0),
      grossPsw: byMethod.reduce((total, row) => total + row.grossPsw, 0),
      netPsw: sum('netPsw'),
      taxPsw: sum('taxPsw'),
      byMethod,
    },
    shifts: { sessions: num(counts.shiftSessions), completed: num(counts.shiftsCompleted) },
    deliveries: {
      assigned: num(counts.deliveriesAssigned),
      completed: num(counts.deliveriesCompleted),
      returned: num(counts.deliveriesReturned),
    },
    calls: {
      made: num(counts.callsMade),
      madeAnswered: num(counts.callsMadeAnswered),
      answered: num(counts.callsAnswered),
    },
  };
}

export async function getPersonalAnalyticsReport(scope: PersonalAnalyticsScope) {
  const [counts, takings] = await Promise.all([
    getPersonalWorkCounts(scope),
    listPersonalTakings(scope),
  ]);
  return buildPersonalAnalyticsReport(scope, counts, takings);
}

import { BadRequest } from '@/server/utils/http-error';
import { listDeliveryPerformanceReportRowsRepo } from '../repository';
import { parseDateInput } from './report-date';

export async function getDeliveryPerformanceReportSvc(input: {
  companyId: string;
  branchId?: string | null;
  riderUserId?: string | null;
  deliveryCashierUserId?: string | null;
  from: string;
  to: string;
}) {
  const from = parseDateInput(input.from);
  const to = parseDateInput(input.to, true);
  if (to < from) {
    throw BadRequest('Invalid date range');
  }

  const rows = await listDeliveryPerformanceReportRowsRepo({
    companyId: input.companyId,
    branchId: input.branchId ?? null,
    riderUserId: input.riderUserId ?? null,
    deliveryCashierUserId: input.deliveryCashierUserId ?? null,
    from,
    to,
  });

  const countsByStatus = new Map<string, number>();
  for (const row of rows) {
    countsByStatus.set(row.deliveryStatus, (countsByStatus.get(row.deliveryStatus) ?? 0) + 1);
  }

  return {
    filters: { ...input, from: from.toISOString(), to: to.toISOString() },
    generatedAt: new Date().toISOString(),
    totals: {
      deliveries: rows.length,
      delivered:
        (countsByStatus.get('DELIVERED_AT_HOME') ?? 0) + (countsByStatus.get('DELIVERED') ?? 0),
      returnedToOffice: countsByStatus.get('RETURNED_TO_OFFICE') ?? 0,
      outForDelivery:
        (countsByStatus.get('DISPATCHED') ?? 0) + (countsByStatus.get('OUT_FOR_DELIVERY') ?? 0),
      deliveryFeesPsw: rows.reduce((sum, row) => sum + Number(row.deliveryFeePsw ?? 0), 0),
      amountPaidPsw: rows.reduce((sum, row) => sum + Number(row.amountPaidPsw ?? 0), 0),
    },
    statusSummary: Array.from(countsByStatus.entries())
      .map(([status, count]) => ({ status, count }))
      .sort((a, b) => a.status.localeCompare(b.status)),
    rows: rows.map((row) => ({
      ...row,
      deliveredAt: row.deliveredAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })),
  };
}

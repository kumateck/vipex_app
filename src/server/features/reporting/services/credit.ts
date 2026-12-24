import { BadRequest } from '@/server/utils/http-error';
import { CustomerCreditSourceType } from '@/db/schemas/enums';
import type { CreditExposureReportRow } from '../repository';
import {
  listCustomerCreditAgingDetailReportRowsRepo,
  listCreditExposureReportRowsRepo,
} from '../repository';
import { parseDateInput } from './report-date';

function includeCreditExposureBucket(row: CreditExposureReportRow, agingBucket?: string | null) {
  if (!agingBucket) return true;
  switch (agingBucket) {
    case 'current':
      return row.bucketCurrentPsw > 0;
    case '1-30':
      return row.bucket1To30Psw > 0;
    case '31-60':
      return row.bucket31To60Psw > 0;
    case '61-90':
      return row.bucket61To90Psw > 0;
    case '91+':
      return row.bucket91PlusPsw > 0;
    default:
      throw BadRequest('Invalid aging bucket');
  }
}

export async function getCreditExposureReportSvc(input: {
  companyId: string;
  branchId?: string | null;
  agingBucket?: string | null;
}) {
  const rows = (await listCreditExposureReportRowsRepo({ companyId: input.companyId })).filter(
    (row) => includeCreditExposureBucket(row, input.agingBucket ?? null),
  );

  return {
    filters: input,
    generatedAt: new Date().toISOString(),
    totals: {
      customers: rows.length,
      outstandingPsw: rows.reduce((sum, row) => sum + row.outstandingPsw, 0),
      creditLimitPsw: rows.reduce((sum, row) => sum + row.creditLimitPsw, 0),
      currentPsw: rows.reduce((sum, row) => sum + row.bucketCurrentPsw, 0),
      bucket1To30Psw: rows.reduce((sum, row) => sum + row.bucket1To30Psw, 0),
      bucket31To60Psw: rows.reduce((sum, row) => sum + row.bucket31To60Psw, 0),
      bucket61To90Psw: rows.reduce((sum, row) => sum + row.bucket61To90Psw, 0),
      bucket91PlusPsw: rows.reduce((sum, row) => sum + row.bucket91PlusPsw, 0),
    },
    rows: rows.map((row) => ({
      ...row,
      oldestChargeAt: row.oldestChargeAt?.toISOString() ?? null,
    })),
  };
}

function formatCustomerCreditSourceType(sourceType: number) {
  switch (sourceType) {
    case CustomerCreditSourceType.PARCEL:
      return 'Parcel';
    case CustomerCreditSourceType.DELIVERY:
      return 'Delivery';
    case CustomerCreditSourceType.MANUAL:
      return 'Manual';
    default:
      return 'Other';
  }
}

export async function getCustomerCreditAgingDetailReportSvc(input: {
  companyId: string;
  customerId?: string | null;
  agingBucket?: string | null;
  from?: string | null;
  to?: string | null;
}) {
  const from = input.from ? parseDateInput(input.from) : null;
  const to = input.to ? parseDateInput(input.to, true) : null;
  if (from && to && to < from) {
    throw BadRequest('Invalid date range');
  }
  if (input.agingBucket) {
    includeCreditExposureBucket(
      {
        customerId: '',
        customerName: '',
        telephone: null,
        creditLimitPsw: 0,
        outstandingPsw: 0,
        oldestChargeAt: null,
        bucketCurrentPsw: input.agingBucket === 'current' ? 1 : 0,
        bucket1To30Psw: input.agingBucket === '1-30' ? 1 : 0,
        bucket31To60Psw: input.agingBucket === '31-60' ? 1 : 0,
        bucket61To90Psw: input.agingBucket === '61-90' ? 1 : 0,
        bucket91PlusPsw: input.agingBucket === '91+' ? 1 : 0,
      },
      input.agingBucket,
    );
  }

  const rows = await listCustomerCreditAgingDetailReportRowsRepo({
    companyId: input.companyId,
    customerId: input.customerId ?? null,
    agingBucket: input.agingBucket ?? null,
    from,
    to,
  });

  return {
    filters: {
      ...input,
      from: from?.toISOString() ?? null,
      to: to?.toISOString() ?? null,
    },
    generatedAt: new Date().toISOString(),
    totals: {
      items: rows.length,
      customers: new Set(rows.map((row) => row.customerId)).size,
      chargeAmountPsw: rows.reduce((sum, row) => sum + row.chargeAmountPsw, 0),
      allocatedAmountPsw: rows.reduce((sum, row) => sum + row.allocatedAmountPsw, 0),
      outstandingAmountPsw: rows.reduce((sum, row) => sum + row.outstandingAmountPsw, 0),
    },
    rows: rows.map((row) => ({
      ...row,
      sourceLabel: formatCustomerCreditSourceType(row.sourceType),
      chargeCreatedAt: row.chargeCreatedAt.toISOString(),
    })),
  };
}

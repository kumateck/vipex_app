import { and, eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { branches } from '@/db/schemas';
import { BranchType } from '@/db/schemas/enums';
import { assertAccountingEnabledSvc } from '@/server/features/accounting/service';
import type { AuthUser } from '@/server/plugins/auth';
import { BadRequest, Forbidden, NotFound } from '@/server/utils/http-error';

const dayMs = 86_400_000;

type EvidencePeriod = { from: string; to: string; branchId?: string };

function parseDay(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    !Number.isFinite(date.getTime()) ||
    date.getUTCFullYear() < 1 ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw BadRequest('Choose valid report dates');
  }
  return date;
}

export async function resolveEvidenceScope(user: AuthUser, query: EvidencePeriod) {
  if (!user.companyId) throw Forbidden('Authenticated user company context is missing');
  const headOffice = user.branchType === BranchType.HEADOFFICE;
  if (!headOffice && (!user.branchId || (query.branchId && query.branchId !== user.branchId))) {
    throw Forbidden('Report access is limited to the authenticated branch');
  }

  const start = parseDay(query.from);
  const end = new Date(parseDay(query.to).getTime() + dayMs);
  const length = end.getTime() - start.getTime();
  if (length < dayMs || length > 366 * dayMs || end.getUTCFullYear() > 9999) {
    throw BadRequest('Choose a report period of 1 to 366 days');
  }

  const branchId = headOffice ? query.branchId : user.branchId;
  if (branchId) {
    const [branch] = await db
      .select({ id: branches.id })
      .from(branches)
      .where(and(eq(branches.id, branchId), eq(branches.companyId, user.companyId)))
      .limit(1);
    if (!branch) throw NotFound('Branch not found');
  }

  return { companyId: user.companyId, branchId: branchId ?? null, start, end };
}

export type EvidenceScope = Awaited<ReturnType<typeof resolveEvidenceScope>>;

export async function resolveAccountingEvidenceScope(user: AuthUser, query: EvidencePeriod) {
  const scope = await resolveEvidenceScope(user, query);
  await assertAccountingEnabledSvc(scope.companyId);
  return scope;
}

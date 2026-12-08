import { and, eq, gte, lt, or, sql, type SQLWrapper } from 'drizzle-orm';
import type { EvidenceScope } from '../evidence/scope';

export function withinEvidencePeriod(column: Parameters<typeof gte>[0], scope: EvidenceScope) {
  return and(gte(column, scope.start), lt(column, scope.end));
}

export function atEitherBranch(
  scope: EvidenceScope,
  source: Parameters<typeof eq>[0],
  destination: Parameters<typeof eq>[0],
) {
  return scope.branchId
    ? or(eq(source, scope.branchId), eq(destination, scope.branchId))
    : undefined;
}

export function countMatching(condition: SQLWrapper) {
  return sql<number>`count(*) filter (where ${condition})`.mapWith(Number);
}

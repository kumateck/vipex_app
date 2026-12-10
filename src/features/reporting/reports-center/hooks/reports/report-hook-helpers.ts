import type { ReportContext } from '../../types/reports-center.types';
import { optionName } from '../../utils/report-format';

interface QueryLike {
  isFetching: boolean;
  error?: unknown;
  refetch: () => unknown;
}

/** Loading, error and retry of one report query. */
export function queryState(query: QueryLike) {
  return {
    loading: query.isFetching,
    error: query.error,
    refetch: () => {
      void query.refetch();
    },
  };
}

/** Date range sent to the API: the loaded range, or the chosen one before the first Load. */
export function queryRange({ applied, draft }: ReportContext) {
  return { from: applied?.from ?? draft.from, to: applied?.to ?? draft.to };
}

export function dateFilters({ draft }: ReportContext) {
  return [
    { label: 'From', value: draft.from },
    { label: 'To', value: draft.to },
  ];
}

export function branchFilter(context: ReportContext, label = 'Branch') {
  return {
    label,
    value: optionName(context.options.branches, context.draft.branchId, 'All branches'),
  };
}

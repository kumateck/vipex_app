/** The parts of an RTK Query result a dashboard needs to show loading and failure. */
export interface DashboardQueryLike {
  isFetching: boolean;
  error?: unknown;
  refetch: () => unknown;
}

/** Combined state of a dashboard's queries: busy while any loads, the first error, Retry. */
export function combineDashboardQueries(queries: readonly DashboardQueryLike[]) {
  const failed = queries.filter((query) => query.error);
  return {
    loading: queries.some((query) => query.isFetching),
    error: failed[0]?.error,
    // Only failed queries are refetched: a query skipped for a missing permission never started.
    retry: () => failed.forEach((query) => void query.refetch()),
  };
}

/** Day range for endpoints that take date-times. */
export function toDateTimeRange(from: string, to: string) {
  return { from: `${from}T00:00:00.000`, to: `${to}T23:59:59.999` };
}

/** Shows a figure only to users allowed to see it. */
export function gated<T extends string | number>(allowed: boolean, value: T): T | '-' {
  return allowed ? value : '-';
}

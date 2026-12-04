/** Searches stop counting matches here; screens show the total as "1,000+". */
export const SEARCH_COUNT_LIMIT = 1_000;

/** Formats a list total: exact totals stay as plain numbers, capped totals read "1,000+". */
export function formatRecordTotal(totalRecords: number, isLowerBound?: boolean) {
  return isLowerBound ? `${totalRecords.toLocaleString('en-US')}+` : String(totalRecords);
}

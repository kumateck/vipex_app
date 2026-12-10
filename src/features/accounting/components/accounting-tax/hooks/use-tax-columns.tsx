import type { TaxColumnProps } from './use-tax-column-props';
import { useTaxItemColumns } from './use-tax-item-columns';
import { useTaxPeriodColumns } from './use-tax-period-columns';

export type { TaxColumnProps } from './use-tax-column-props';

/** Columns for the filing periods and tax journal items tables. */
export function useTaxColumns(props: TaxColumnProps) {
  const periodColumns = useTaxPeriodColumns(props);
  const itemColumns = useTaxItemColumns(props);
  return { itemColumns, periodColumns };
}

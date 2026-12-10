import type { VxColumnDef } from '@/shared/datatable';
import type { TaxFilingPeriodRow } from '../../../api';
import { AccountingClientTable, AccountingTableSection } from '../../accounting-table';

const getRowId = (row: TaxFilingPeriodRow) => row.id;

export function TaxFilingPeriodsTableCard(props: {
  columns: VxColumnDef<TaxFilingPeriodRow>[];
  isLoading: boolean;
  periods: TaxFilingPeriodRow[];
}) {
  return (
    <AccountingTableSection
      title="Filing Periods"
      description="Keep filing periods visible so accounting and audit users can reconcile what was reviewed and filed."
    >
      <AccountingClientTable
        label="Filing periods"
        tableId="tax-filing-periods"
        columns={props.columns}
        getRowId={getRowId}
        rows={props.periods}
        loading={props.isLoading}
        searchPlaceholder="Search filing periods"
        emptyTitle="No filing periods"
      />
    </AccountingTableSection>
  );
}

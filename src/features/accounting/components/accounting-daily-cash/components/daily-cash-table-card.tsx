import type { VxColumnDef } from '@/shared/datatable';
import type { DailyCashConfirmationRow } from '../../../api';
import { AccountingClientTable, AccountingTableSection } from '../../accounting-table';
import type { DailyCashPageView } from '../types/accounting-daily-cash.types';

const getRowId = (row: DailyCashConfirmationRow) => row.id;

const TITLES: Record<DailyCashPageView, string> = {
  recorded: 'Recorded Confirmations',
  approvals: 'Approval Queue',
  drafts: 'Draft Confirmations',
  main: 'Draft Confirmations',
};

export function DailyCashTableCard(props: {
  columns: VxColumnDef<DailyCashConfirmationRow>[];
  isFetching: boolean;
  rows: DailyCashConfirmationRow[];
  view: DailyCashPageView;
}) {
  return (
    <AccountingTableSection
      title={TITLES[props.view]}
      description={
        props.view === 'recorded'
          ? 'Confirmed rows can be posted into the ledger; posted rows remain as audit records.'
          : 'Draft rows can be confirmed before they become eligible for posting.'
      }
    >
      <AccountingClientTable
        label={TITLES[props.view]}
        tableId={`daily-cash-${props.view}`}
        columns={props.columns}
        getRowId={getRowId}
        rows={props.rows}
        loading={props.isFetching && props.rows.length === 0}
        refreshing={props.isFetching && props.rows.length > 0}
        searchPlaceholder="Search daily cash confirmations"
        emptyTitle="No daily cash confirmations"
      />
    </AccountingTableSection>
  );
}

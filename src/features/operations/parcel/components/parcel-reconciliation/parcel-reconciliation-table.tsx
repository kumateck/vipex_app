import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import type { ParcelReconciliationCaseRow } from '../../api/parcel.api';
import type { useReconciliationCaseList } from './use-reconciliation-case-list';
import { useReconciliationColumns } from './use-reconciliation-columns';

type ParcelReconciliationTableProps = {
  list: ReturnType<typeof useReconciliationCaseList>;
  canApprove: boolean;
  canExecute: boolean;
  canUndo: boolean;
  onApproveCase: (reconciliationCase: ParcelReconciliationCaseRow) => void;
  onExecuteCase: (reconciliationCase: ParcelReconciliationCaseRow) => void;
  onUndoCase: (reconciliationCase: ParcelReconciliationCaseRow) => void;
};

const getRowId = (row: ParcelReconciliationCaseRow) => row.id;

export function ParcelReconciliationTable({
  list,
  canApprove,
  canExecute,
  canUndo,
  onApproveCase,
  onExecuteCase,
  onUndoCase,
}: ParcelReconciliationTableProps) {
  const { table, listQuery, searching, onSearchChange, onSearchSubmit } = list;
  const columns = useReconciliationColumns({
    canApprove,
    canExecute,
    canUndo,
    onApproveCase,
    onExecuteCase,
    onUndoCase,
  });
  const listProps = serverListProps(table, listQuery, 'Reconciliation cases could not be loaded.');

  return (
    <ServerDataTable
      label="Parcel reconciliation cases"
      tableId="parcel-reconciliation-cases"
      columns={columns}
      getRowId={getRowId}
      sorting={table.sorting}
      onSortingChange={table.onSortingChange}
      emptyTitle={searching ? 'No cases match this search' : 'No reconciliation cases'}
      toolbar={
        <FilterBar
          search={{
            value: table.search,
            onChange: onSearchChange,
            placeholder: 'Search by booking, tracking, telephone, or note',
            onSubmit: onSearchSubmit,
          }}
          active={searching}
          onReset={() => onSearchChange('')}
        />
      }
      {...listProps}
    />
  );
}

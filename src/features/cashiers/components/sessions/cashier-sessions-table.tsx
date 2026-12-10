import { useMemo } from 'react';
import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import { Label } from '@/components/ui/label';
import { DatePicker } from '@/components/ui/date-picker';
import { createCashierSessionColumns } from '../cashier-session-columns';
import type { CashierSession } from '../../types/cashier.types';
import type { useCashierSessionList } from './use-cashier-session-list';

const getRowId = (row: CashierSession) => row.id;

interface CashierSessionsTableProps {
  list: ReturnType<typeof useCashierSessionList>;
  onCloseSession: (sessionId: string) => void;
}

export function CashierSessionsTable({ list, onCloseSession }: CashierSessionsTableProps) {
  const columns = useMemo(() => createCashierSessionColumns(onCloseSession), [onCloseSession]);
  const { table } = list;
  const listProps = serverListProps(table, list.listQuery, 'Cashier sessions could not be loaded.');
  const searching = Boolean(table.request.search);

  return (
    <ServerDataTable
      label="Cashier sessions"
      tableId="cashier-sessions"
      columns={columns}
      getRowId={getRowId}
      sorting={table.sorting}
      onSortingChange={table.onSortingChange}
      emptyTitle={searching ? 'No sessions match this search' : 'No sessions on this date'}
      toolbar={
        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search sessions...',
          }}
          active={searching}
          onReset={() => table.setSearch('')}
        >
          <div className="flex items-center gap-2">
            <Label>Session Date</Label>
            <DatePicker date={list.selectedDate} onDateChange={list.onDateChange} />
          </div>
        </FilterBar>
      }
      {...listProps}
      rows={list.rows}
    />
  );
}

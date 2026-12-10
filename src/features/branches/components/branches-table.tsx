import { useMemo } from 'react';
import { ServerDataTable } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import { useBranchesList } from '../hooks/use-branches-list';
import type { Branch } from '../types/branch.types';
import { createBranchColumns } from './branch-columns';

const getRowId = (branch: Branch) => branch.id;

export function BranchesTable() {
  const list = useBranchesList();
  const columns = useMemo(() => createBranchColumns(), []);
  const { table } = list;

  return (
    <ServerDataTable
      label="Branches"
      tableId="branches"
      columns={columns}
      getRowId={getRowId}
      sorting={table.sorting}
      onSortingChange={table.onSortingChange}
      columnToggle
      emptyTitle={list.filtered ? 'No branches match this search' : 'No branches yet'}
      toolbar={
        <FilterBar
          search={{
            value: table.search,
            onChange: table.setSearch,
            placeholder: 'Search branches',
          }}
          active={list.filtered}
          onReset={() => table.setSearch('')}
        />
      }
      {...list.tableProps}
    />
  );
}

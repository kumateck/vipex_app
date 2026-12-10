import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ServerDataTable, serverListProps, type VxColumnDef, type VxRow } from '@/shared/datatable';
import { FilterBar } from '@/shared/layout';
import type { StockLocationTab, useStockListTable } from '../hooks/use-stock-list-table';

type StockList = ReturnType<typeof useStockListTable>;

interface ListResult<TRow> {
  data?: { data?: TRow[]; meta?: { page?: number; pageSize?: number; totalRecords?: number } };
  isLoading: boolean;
  isFetching: boolean;
  error?: unknown;
  refetch: () => unknown;
}

interface Props<TRow extends VxRow & { id: string }> {
  /** Plural noun, for example "stock transfers". */
  noun: string;
  tableId: string;
  list: StockList;
  result: ListResult<TRow>;
  columns: VxColumnDef<TRow>[];
}

const getRowId = (row: { id: string }) => row.id;

/** Location-type tabs above a server table: the layout every stock list shares. */
export function StockListTable<TRow extends VxRow & { id: string }>({
  noun,
  tableId,
  list,
  result,
  columns,
}: Props<TRow>) {
  const { table } = list;
  const label = noun.charAt(0).toUpperCase() + noun.slice(1);
  const searching = table.search.trim() !== '';

  return (
    <div className="space-y-3">
      <Tabs
        value={list.locationTab}
        onValueChange={(value) => list.setLocationTab(value as StockLocationTab)}
      >
        <TabsList className="grid h-auto w-full max-w-xl grid-cols-4">
          <TabsTrigger value="all">All Types</TabsTrigger>
          <TabsTrigger value="main">Main Store</TabsTrigger>
          <TabsTrigger value="branch">Branch Store</TabsTrigger>
          <TabsTrigger value="consumption">Consumption</TabsTrigger>
        </TabsList>
      </Tabs>
      <ServerDataTable
        label={label}
        tableId={tableId}
        columns={columns}
        getRowId={getRowId}
        sorting={table.sorting}
        onSortingChange={table.onSortingChange}
        columnToggle
        emptyTitle={searching ? `No ${noun} match this search` : `No ${noun} yet`}
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: `Search ${noun}`,
            }}
            active={searching}
            onReset={() => table.setSearch('')}
          />
        }
        {...serverListProps(table, result, `${label} could not be loaded.`)}
      />
    </div>
  );
}

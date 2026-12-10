import { useMemo } from 'react';
import { columnLabel } from '../lib/column-label';
import {
  useTable,
  vxFeatures,
  type SortingState,
  type VxColumnDef,
  type VxRow,
  type VxTable,
} from '../lib/engine';
import { useColumnVisibility } from './use-column-visibility';

const NO_ROWS: never[] = [];

interface Options<TData extends VxRow> {
  tableId: string | undefined;
  columns: readonly VxColumnDef<TData>[];
  rows: readonly TData[];
  getRowId: (row: TData) => string;
  sorting: SortingState;
  onSortingChange: (sorting: SortingState) => void;
  manualSorting: boolean;
}

/** Table engine for the new tables: sorting from the caller, column visibility kept here. */
export function useTableEngine<TData extends VxRow>(options: Options<TData>) {
  const { tableId, columns, rows, getRowId, sorting, onSortingChange, manualSorting } = options;
  // The engine re-processes when these references change; give it stable ones.
  const data = useMemo(() => (rows.length ? [...rows] : NO_ROWS), [rows]);
  const columnDefs = useMemo(() => [...columns], [columns]);
  const { visibility, setVisibility, setColumnVisible, showAllColumns } =
    useColumnVisibility(tableId);

  const table: VxTable<TData> = useTable({
    features: vxFeatures,
    columns: columnDefs,
    data,
    getRowId,
    manualSorting,
    manualPagination: true,
    manualFiltering: true,
    // Unsized columns share the room the sized ones leave (TanStack's default is 150 px).
    defaultColumn: { size: 0, minSize: 0 },
    sortDescFirst: false,
    enableSortingRemoval: true,
    state: { sorting, columnVisibility: visibility },
    onSortingChange: (updater) =>
      onSortingChange(typeof updater === 'function' ? updater(sorting) : updater),
    onColumnVisibilityChange: (updater) =>
      setVisibility((current) => (typeof updater === 'function' ? updater(current) : updater)),
  });

  const toggleColumns = table.getAllLeafColumns().map((column) => {
    const header = column.columnDef.header;
    return {
      id: column.id,
      label: typeof header === 'string' && header ? header : columnLabel(column.id),
      visible: column.getIsVisible(),
      canHide: column.getCanHide(),
    };
  });

  return { table, toggleColumns, setColumnVisible, showAllColumns };
}

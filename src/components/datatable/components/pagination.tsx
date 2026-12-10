import type { VxRow, VxTable } from '@/shared/datatable';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PaginationMeta } from '@/server/types/pagination.types';
import { formatRecordTotal } from '@/shared/pagination/record-total';

interface DataTablePaginationProps<TData extends VxRow> {
  table: VxTable<TData>;
  mode: 'client' | 'server' | 'grid';
  meta?: PaginationMeta;
  pageSizeOptions?: number[];
}

export function DataTablePagination<TData extends VxRow>({
  table,
  mode,
  meta,
  pageSizeOptions = [10, 20, 30, 40, 50],
}: DataTablePaginationProps<TData>) {
  if (mode === 'grid') return null;

  const state = table.state.pagination;
  const pageIndex = mode === 'server' ? Math.max((meta?.page ?? 1) - 1, 0) : state.pageIndex;
  const pageSize = mode === 'server' ? (meta?.pageSize ?? state.pageSize) : state.pageSize;
  const pageCount =
    mode === 'server' ? (meta?.totalPages ?? table.getPageCount()) : table.getPageCount();
  const totalRows =
    mode === 'server' ? (meta?.totalRecords ?? 0) : table.getFilteredRowModel().rows.length;
  // A capped search total reads "1,000+" and its page count "50+".
  const isLowerBound = mode === 'server' && meta?.totalRecordsIsLowerBound === true;

  return (
    <div className="flex items-center justify-between px-2 py-4">
      <div className="flex-1 text-sm text-muted-foreground">
        {table.getFilteredSelectedRowModel().rows.length} of{' '}
        {formatRecordTotal(totalRows, isLowerBound)} row(s) selected.
      </div>
      <div className="flex items-center space-x-6 lg:space-x-8">
        <div className="flex items-center space-x-2">
          <p className="text-sm font-medium">Rows per page</p>
          <Select
            value={`${pageSize}`}
            onValueChange={(value) => {
              table.setPageSize(Number(value));
            }}
          >
            <SelectTrigger className="h-8 w-[70px]">
              <SelectValue placeholder={pageSize} />
            </SelectTrigger>
            <SelectContent side="top">
              {pageSizeOptions.map((pageSize) => (
                <SelectItem key={pageSize} value={`${pageSize}`}>
                  {pageSize}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex w-[100px] items-center justify-center text-sm font-medium">
          Page {pageIndex + 1} of {pageCount}
          {isLowerBound ? '+' : ''}
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            className="hidden h-8 w-8 p-0 lg:flex"
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
          >
            <span className="sr-only">Go to first page</span>
            <ChevronsLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            className="h-8 w-8 p-0"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <span className="sr-only">Go to previous page</span>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            className="h-8 w-8 p-0"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <span className="sr-only">Go to next page</span>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            className="hidden h-8 w-8 p-0 lg:flex"
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
          >
            <span className="sr-only">Go to last page</span>
            <ChevronsRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

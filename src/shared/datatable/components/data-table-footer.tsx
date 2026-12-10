import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { clampPage, pageCount, pageSizeOptions, pageWindow, rowRange } from '../lib/pagination';
import type { DataTablePaging } from '../lib/types';

export function DataTableFooter({
  paging,
  rowsOnPage,
  refreshing,
  selectedCount,
}: {
  paging: DataTablePaging;
  rowsOnPage: number;
  refreshing: boolean;
  selectedCount: number | null;
}) {
  const pages = pageCount(paging.totalRows, paging.pageSize);
  const page = clampPage(paging.page, paging.totalRows, paging.pageSize);
  const range = rowRange(page, paging.pageSize, paging.totalRows, rowsOnPage);
  const go = (next: number) => {
    const target = Math.min(Math.max(1, next), pages);
    if (target !== paging.page) paging.onPageChange(target);
  };

  return (
    <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-3 py-2 text-xs">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span role="status">
          {refreshing ? 'Updating… ' : ''}
          {paging.totalRows === 0 ? 'No rows' : `${range.from}–${range.to} of ${paging.totalRows}`}
          {selectedCount ? ` · ${selectedCount} selected` : ''}
        </span>
        <label className="flex items-center gap-2">
          Rows per page
          <Select
            value={String(paging.pageSize)}
            onValueChange={(value) => paging.onPageSizeChange(Number(value))}
          >
            <SelectTrigger aria-label="Rows per page" className="h-control-sm w-[4.5rem] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent side="top">
              {pageSizeOptions(paging.pageSize, paging.pageSizes).map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      </div>
      <nav aria-label="Pagination" className="flex items-center gap-1">
        <Button
          type="button"
          size="icon-sm"
          variant="outline"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => go(page - 1)}
        >
          <ChevronLeft />
        </Button>
        {pageWindow(page, pages).map((item, index) =>
          item === 'gap' ? (
            <span key={`gap-${index}`} aria-hidden="true" className="px-1">
              …
            </span>
          ) : (
            <Button
              key={item}
              type="button"
              size="sm"
              variant={item === page ? 'default' : 'outline'}
              className="h-control-sm min-w-7 px-2 text-xs"
              aria-label={`Page ${item}`}
              aria-current={item === page ? 'page' : undefined}
              onClick={() => go(item)}
            >
              {item}
            </Button>
          ),
        )}
        <Button
          type="button"
          size="icon-sm"
          variant="outline"
          aria-label="Next page"
          disabled={page >= pages}
          onClick={() => go(page + 1)}
        >
          <ChevronRight />
        </Button>
      </nav>
    </div>
  );
}

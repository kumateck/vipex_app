import type { ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FilterDialog } from './filter-dialog';

export interface FilterBarProps {
  search?: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    label?: string;
    /**
     * Search only when the user presses Enter or the Search button (for expensive server searches,
     * paired with `useServerTable({ searchMode: 'submit' })`). Omit to search while typing.
     */
    onSubmit?: () => void;
  };
  /** Filter controls (selects, date range pickers). */
  children?: ReactNode;
  /**
   * Put the filter controls behind a "Filters" button and dialog instead of in the toolbar, so the
   * list keeps its height for rows. Used on the parcel operations lists.
   */
  filtersInDialog?: boolean;
  /** Filters in use, shown on the Filters button. */
  activeFilters?: number;
  /** Shown when any filter is active; clears search and filters. */
  onReset?: () => void;
  active?: boolean;
}

/** Search and filters for a list or report, placed in the table toolbar or above it. */
export function FilterBar({
  search,
  children,
  onReset,
  active = false,
  filtersInDialog = false,
  activeFilters = 0,
}: FilterBarProps) {
  return (
    <div role="search" className="flex flex-wrap items-center gap-2">
      {search ? (
        <form
          className="flex w-full max-w-md min-w-48 flex-1 items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            search.onSubmit?.();
          }}
        >
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
            />
            <Input
              type="search"
              value={search.value}
              onChange={(event) => search.onChange(event.target.value)}
              placeholder={search.placeholder ?? 'Search'}
              aria-label={search.label ?? search.placeholder ?? 'Search'}
              className="pl-8"
            />
          </div>
          {search.onSubmit ? (
            <Button type="submit" variant="outline">
              Search
            </Button>
          ) : null}
        </form>
      ) : null}
      {filtersInDialog && children ? (
        <FilterDialog activeCount={activeFilters} onReset={onReset}>
          {children}
        </FilterDialog>
      ) : (
        children
      )}
      {onReset && active ? (
        <Button type="button" size="sm" variant="ghost" onClick={onReset}>
          <X aria-hidden="true" />
          Reset
        </Button>
      ) : null}
    </div>
  );
}

import { ClientDataTable } from '@/shared/datatable';
import type { ReorderSuggestion } from '@/features/inventory/stock/types/inventory-stock.types';
import { SUGGESTION_COLUMNS } from './reorder-columns';

const getRowId = (row: ReorderSuggestion) => `${row.locationId}:${row.productId}`;

type ReorderSuggestionsTableProps = {
  rows: ReorderSuggestion[];
  isLoading: boolean;
  error?: string | null;
  onRetry?: () => void;
};

export function ReorderSuggestionsTable({
  rows,
  isLoading,
  error,
  onRetry,
}: ReorderSuggestionsTableProps) {
  return (
    <ClientDataTable
      label="Suggested replenishments"
      tableId="inventory-reorder-suggestions"
      columns={SUGGESTION_COLUMNS}
      getRowId={getRowId}
      rows={rows}
      loading={isLoading}
      error={error}
      onRetry={onRetry}
      emptyTitle="No reorder suggestions for the selected scope."
    />
  );
}

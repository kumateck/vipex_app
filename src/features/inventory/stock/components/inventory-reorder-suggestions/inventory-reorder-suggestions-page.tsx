import { formatDateTime as formatDateTimeShared } from '@/lib/dates';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, FilterSelect, FormSection, ListPage, ALL } from '@/shared/layout';
import type { InventoryReorderPolicy } from '@/features/inventory/stock/types/inventory-stock.types';
import { useReorderSuggestionsPage } from '../../hooks/use-reorder-suggestions-page';
import { POLICY_COLUMNS } from './reorder-columns';
import { ReorderPolicyForm } from './reorder-policy-form';
import { ReorderSuggestionsTable } from './reorder-suggestions-table';

const policyId = (row: InventoryReorderPolicy) => row.id;

export function InventoryReorderSuggestionsPage() {
  const page = useReorderSuggestionsPage();
  const { suggestions, policies } = page;
  const data = suggestions.data;

  return (
    <ListPage
      title="Reorder Suggestions"
      description={
        suggestions.isLoading
          ? 'Generating suggestions...'
          : `${data?.totalRows ?? 0} suggestions generated${
              data?.generatedAt ? ` at ${formatDateTimeShared(data.generatedAt)}` : ''
            }`
      }
      back={{ to: '/inventory', label: 'Back to inventory dashboard' }}
    >
      <section aria-labelledby="reorder-suggested" className="space-y-2">
        <h2 id="reorder-suggested" className="text-sm font-semibold">
          Suggested replenishments
        </h2>
        <FilterBar active={page.locationId !== ALL} onReset={() => page.setLocationId(ALL)}>
          <FilterSelect
            label="Location"
            allLabel="All locations"
            value={page.locationId}
            onChange={page.setLocationId}
            options={page.locationOptions}
          />
        </FilterBar>
        <ReorderSuggestionsTable
          rows={data?.rows ?? []}
          isLoading={suggestions.isLoading}
          error={suggestions.error ? 'Reorder suggestions could not be loaded.' : null}
          onRetry={() => void suggestions.refetch()}
        />
      </section>

      <FormSection title="Reorder policy rules" columns={1}>
        <ReorderPolicyForm onSaved={page.onPolicySaved} />
      </FormSection>
      <ClientDataTable
        label="Reorder policy rules"
        tableId="inventory-reorder-policies"
        columns={POLICY_COLUMNS}
        getRowId={policyId}
        rows={policies.data ?? []}
        loading={policies.isLoading}
        error={policies.error ? 'Reorder policies could not be loaded.' : null}
        onRetry={() => void policies.refetch()}
        emptyTitle="No reorder policies yet."
      />
    </ListPage>
  );
}

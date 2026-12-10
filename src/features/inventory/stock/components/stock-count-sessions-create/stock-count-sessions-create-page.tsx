import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { FormSection } from '@/shared/layout';
import { Textarea } from '@/components/ui/textarea';
import { MultiSelect } from '@/components/ui/multi-select';
import { SearchableSelect, type SearchableSelectOption } from '@/components/ui/searchable-select';
import { useCreateStockCountSessionMutation } from '@/features/inventory/api';
import { useAuthStore } from '@/stores/auth-store';
import { InventoryFormPage } from '../../../shared';
import { locationTypeLabel } from '../../utils/inventory-status-labels';
import { useListInventoryLocationOptionsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import { useListInventoryProductOptionsQuery } from '@/features/inventory/products/api/inventory-products.api';

export function StockCountSessionsCreatePage() {
  const navigate = useNavigate();
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const [locationId, setLocationId] = useState('');
  const [notes, setNotes] = useState('');
  const [productIds, setProductIds] = useState<string[]>([]);
  const [createSession, { isLoading }] = useCreateStockCountSessionMutation();
  const { data: locations = [], isLoading: isLoadingLocations } =
    useListInventoryLocationOptionsQuery({ companyId }, { skip: !companyId });
  const { data: products = [], isLoading: isLoadingProducts } = useListInventoryProductOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const locationOptions = useMemo<SearchableSelectOption[]>(
    () =>
      locations.map((location) => ({
        value: location.id,
        label: location.name,
        searchText: `${locationTypeLabel(location.locationType)} ${location.id}`,
      })),
    [locations],
  );

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!locationId.trim()) {
      toast.error('Location is required');
      return;
    }
    try {
      const result = await createSession({
        locationId: locationId.trim(),
        notes: notes.trim() || undefined,
        productIds: productIds.length ? productIds : undefined,
      }).unwrap();
      toast.success('Stock count session created');
      navigate(`/inventory/stock-count-sessions/view/${result.id}`);
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to create session');
    }
  };

  return (
    <InventoryFormPage
      title="Create Stock Count Session"
      back={{ to: '/inventory/stock-count-sessions', label: 'Back to sessions' }}
      onSubmit={onSubmit}
      submitLabel="Create Session"
      submittingLabel="Creating..."
      isSubmitting={isLoading}
    >
      <FormSection title="Session" columns={1}>
        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor="locationId">
            Location
          </label>
          <SearchableSelect
            options={locationOptions}
            value={locationId}
            onValueChange={setLocationId}
            placeholder={isLoadingLocations ? 'Loading locations...' : 'Select location'}
            searchPlaceholder="Search location"
            emptyMessage="No inventory locations found."
            isLoading={isLoadingLocations}
            disabled={isLoading || !companyId}
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium">Scope Products (Optional)</label>
          <MultiSelect
            options={products}
            value={productIds}
            onValueChange={setProductIds}
            getLabel={(option) => `${option.name} (${option.sku})`}
            getValue={(option) => option.id}
            placeholder={isLoadingProducts ? 'Loading products...' : 'Select specific products'}
            searchPlaceholder="Search product"
            emptyMessage="No products found."
            disabled={isLoading || isLoadingProducts || !companyId}
          />
          <p className="text-xs text-muted-foreground">
            Leave empty to generate lines for all products currently stocked at this location.
          </p>
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor="notes">
            Notes
          </label>
          <Textarea id="notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
        </div>
      </FormSection>
    </InventoryFormPage>
  );
}

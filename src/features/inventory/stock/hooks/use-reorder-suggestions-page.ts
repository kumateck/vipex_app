import { useCallback, useMemo, useState } from 'react';
import { useListInventoryLocationOptionsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import {
  useListInventoryReorderPoliciesQuery,
  useListReorderSuggestionsQuery,
} from '@/features/inventory/api';
import { ALL } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';

/** Reorder suggestions for a location scope, plus the policy rules that drive them. */
export function useReorderSuggestionsPage() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const [locationId, setLocationId] = useState<string>(ALL);

  const { data: locations = [] } = useListInventoryLocationOptionsQuery(
    { companyId },
    { skip: !companyId },
  );

  const queryArg = useMemo(
    () =>
      companyId ? { companyId, locationId: locationId === ALL ? null : locationId } : undefined,
    [companyId, locationId],
  );

  const suggestions = useListReorderSuggestionsQuery(queryArg, {
    skip: !queryArg,
    refetchOnMountOrArgChange: true,
  });
  const policies = useListInventoryReorderPoliciesQuery(companyId ? { companyId } : undefined, {
    skip: !companyId,
    refetchOnMountOrArgChange: true,
  });

  const { refetch: refetchSuggestions } = suggestions;
  const { refetch: refetchPolicies } = policies;
  const onPolicySaved = useCallback(() => {
    void refetchPolicies();
    void refetchSuggestions();
  }, [refetchPolicies, refetchSuggestions]);

  const locationOptions = useMemo(
    () => locations.map((location) => ({ value: location.id, label: location.name })),
    [locations],
  );

  return {
    locationId,
    setLocationId,
    locationOptions,
    suggestions,
    policies,
    onPolicySaved,
  };
}

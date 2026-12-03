import { useCallback, useRef, useState } from 'react';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { useAuth } from '@mobile/providers/auth-provider';
import type { ParcelSearchRow } from '@mobile/types/parcels';
import { searchQueueParcels } from '../services';

type Results = {
  scope: string;
  term: string;
  page: number;
  totalPages: number;
  rows: ParcelSearchRow[];
  loading: boolean;
  error: string | null;
};

export function useQueueParcelSearch(input: {
  companyId?: string | null;
  branchId?: string | null;
  locationId?: string;
  allowed: boolean;
}) {
  const { companyId, branchId, locationId, allowed } = input;
  const { withAuth } = useAuth();
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Results>();
  const request = useRef(0);
  const scope = JSON.stringify([companyId, branchId, locationId]);
  const current = results?.scope === scope ? results : undefined;

  const load = useCallback(
    async (value: string, page: number) => {
      const term = value.trim();
      if (!allowed || !companyId || !branchId || !term) return;
      const id = ++request.current;
      const waiting: Results = {
        scope,
        term,
        page,
        totalPages: 1,
        rows: [],
        loading: true,
        error: null,
      };
      setResults(waiting);
      try {
        const response = await withAuth((token) =>
          searchQueueParcels(token, { search: term, companyId, branchId, locationId, page }),
        );
        if (id !== request.current) return;
        setResults({
          ...waiting,
          rows: response.data ?? [],
          totalPages: response.meta?.totalPages ?? 1,
          loading: false,
        });
      } catch (error) {
        if (id !== request.current) return;
        setResults({
          ...waiting,
          loading: false,
          error: getMobileErrorMessage(error, 'Unable to find parcels. Try again.'),
        });
      }
    },
    [allowed, branchId, companyId, locationId, scope, withAuth],
  );

  return {
    search,
    setSearch,
    results: current,
    runSearch: () => load(search, 1),
    changePage: (page: number) => (current ? load(current.term, page) : Promise.resolve()),
    reload: () => (current ? load(current.term, current.page) : Promise.resolve()),
  };
}

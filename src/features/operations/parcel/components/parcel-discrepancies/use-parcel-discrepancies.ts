import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useListBranchOptionsQuery } from '@/features/branches/api/branches.api';
import { useServerTable } from '@/shared/datatable';
import { useAuthStore } from '@/stores/auth-store';
import {
  type ParcelDiscrepancyRow,
  useListOpenParcelDiscrepanciesQuery,
  useResolveParcelDiscrepancyMutation,
} from '../../api/parcel.api';

/** Open discrepancies at this branch: paged list (search while typing), branch names, resolve. */
export function useParcelDiscrepancies() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const branchId = user?.branch?.id ?? null;

  const serverFilters = useMemo(
    () => ({ companyId: companyId ?? undefined, branchId: branchId ?? undefined }),
    [branchId, companyId],
  );
  // The discrepancy list is not the heavy parcel search, so it keeps searching while typing.
  const table = useServerTable({ filters: serverFilters });
  const listQuery = useListOpenParcelDiscrepanciesQuery(table.request, { skip: !companyId });
  const [resolveDiscrepancy, { isLoading: isResolving }] = useResolveParcelDiscrepancyMutation();
  const { data: branchOptions = [] } = useListBranchOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const branchNameById = useMemo(
    () => new Map(branchOptions.map((branch) => [branch.id, branch.name])),
    [branchOptions],
  );

  const [resolvingRow, setResolvingRow] = useState<ParcelDiscrepancyRow | null>(null);
  const [viewingRow, setViewingRow] = useState<ParcelDiscrepancyRow | null>(null);

  const handleResolve = async (resolutionNote: string) => {
    if (!resolvingRow) return;
    try {
      await resolveDiscrepancy({
        id: resolvingRow.id,
        resolutionNote: resolutionNote.trim() || null,
      }).unwrap();
      toast.success('Discrepancy resolved');
      setResolvingRow(null);
      await listQuery.refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to resolve discrepancy');
    }
  };

  return {
    table,
    listQuery,
    branchNameById,
    resolve: { row: resolvingRow, setRow: setResolvingRow, isResolving, handleResolve },
    view: { row: viewingRow, setRow: setViewingRow },
  };
}

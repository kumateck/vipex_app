import { useMemo } from 'react';
import { useListSelfServiceDestinationBranchesQuery } from '../api/self-service-public.api';

/** Destination branch names by ID, from the list the customer already loaded. */
export function useSelfServiceDestinationNames(branchId: string, sessionToken: string) {
  const { data = [] } = useListSelfServiceDestinationBranchesQuery(
    { sourceBranchId: branchId, sessionToken },
    { skip: !branchId || !sessionToken },
  );
  return useMemo(() => new Map(data.map((branch) => [branch.id, branch.name])), [data]);
}

import { useMemo } from 'react';
import { useAuth } from '@mobile/providers/auth-provider';
import { workSectionsFor } from '../utils/work-menu';

/** The work screens the signed-in user may open, grouped for the Work tab. */
export function useWorkSections() {
  const { session } = useAuth();
  const permissions = session.user?.permissions;
  return useMemo(() => workSectionsFor(permissions ?? []), [permissions]);
}

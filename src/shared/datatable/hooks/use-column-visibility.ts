import { useCallback, useEffect, useState } from 'react';
import type { VisibilityState } from '../lib/engine';
import {
  browserStorage,
  readColumnVisibility,
  writeColumnVisibility,
} from '../lib/column-visibility-storage';

/** Column visibility, remembered in this browser when the table has a `tableId`. */
export function useColumnVisibility(tableId: string | undefined) {
  const [visibility, setVisibility] = useState<VisibilityState>(() =>
    tableId ? readColumnVisibility(tableId, browserStorage()) : {},
  );

  useEffect(() => {
    if (tableId) writeColumnVisibility(tableId, visibility, browserStorage());
  }, [tableId, visibility]);

  const setColumnVisible = useCallback(
    (id: string, visible: boolean) => setVisibility((current) => ({ ...current, [id]: visible })),
    [],
  );
  const showAllColumns = useCallback(() => setVisibility({}), []);

  return { visibility, setVisibility, setColumnVisible, showAllColumns };
}

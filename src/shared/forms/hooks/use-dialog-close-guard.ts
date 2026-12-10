import { useCallback, useContext, useId, useMemo, useState } from 'react';
import { dirtyFormRegistry } from '../utils/dirty-form-registry';
import { DirtyFormScopeContext } from '../utils/dirty-form-scope';

interface DialogCloseGuardOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Lets a dialog ask before closing (Escape, overlay click, close button) over a form with unsaved
 * edits. Forms inside register under the returned `scopes`; a close the app makes itself (a Cancel
 * or a successful save setting `open` to false) is not intercepted.
 */
export function useDialogCloseGuard({ open, defaultOpen, onOpenChange }: DialogCloseGuardOptions) {
  const scope = useId();
  const parentScopes = useContext(DirtyFormScopeContext);
  const scopes = useMemo(() => [...parentScopes, scope], [parentScopes, scope]);
  const [innerOpen, setInnerOpen] = useState(defaultOpen ?? false);
  const [confirming, setConfirming] = useState(false);

  const commit = useCallback(
    (next: boolean) => {
      setInnerOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next && dirtyFormRegistry.hasDirtyForms(scope)) {
        setConfirming(true);
        return;
      }
      commit(next);
    },
    [commit, scope],
  );

  const leave = useCallback(() => {
    setConfirming(false);
    commit(false);
  }, [commit]);
  const stay = useCallback(() => setConfirming(false), []);

  return {
    scopes,
    open: open ?? innerOpen,
    onOpenChange: handleOpenChange,
    confirming,
    leave,
    stay,
  };
}

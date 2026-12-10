import { useContext, useEffect, useId } from 'react';
import { dirtyFormRegistry } from '../utils/dirty-form-registry';
import { DirtyFormScopeContext } from '../utils/dirty-form-scope';

/**
 * Reports whether this form holds unsaved edits, so leaving the page, closing its dialog or closing
 * the desktop app asks first. React Hook Form forms get it from `Form`, `FormFields` or
 * `UnsavedChangesPrompt`; call it directly for a form kept in `useState`.
 */
export function useDirtyFormRegistration(dirty: boolean) {
  const id = useId();
  const scopes = useContext(DirtyFormScopeContext);

  useEffect(() => {
    dirtyFormRegistry.setDirty(id, dirty, scopes);
  }, [id, dirty, scopes]);

  useEffect(() => () => dirtyFormRegistry.remove(id), [id]);
}

import { useSyncExternalStore } from 'react';
import { dirtyFormRegistry } from '../utils/dirty-form-registry';

const hasAnyDirtyForm = () => dirtyFormRegistry.hasDirtyForms();
const serverSnapshot = () => false;

/** True while any mounted form holds unsaved edits. */
export function useHasDirtyForms() {
  return useSyncExternalStore(dirtyFormRegistry.subscribe, hasAnyDirtyForm, serverSnapshot);
}

interface GuardState {
  isDirty: boolean;
  isSubmitting: boolean;
  isSubmitSuccessful: boolean;
}

/** A form counts as unsaved while it is dirty and not saving or just saved. */
export function isUnsavedFormState(state: GuardState): boolean {
  return state.isDirty && !state.isSubmitting && !state.isSubmitSuccessful;
}

/** Block a route change only for unsaved edits; saving (and the redirect after it) never blocks. */
export function shouldBlockNavigation(
  state: GuardState,
  currentPath: string,
  nextPath: string,
): boolean {
  if (!isUnsavedFormState(state)) return false;
  return currentPath !== nextPath;
}

/** The single route blocker asks only when a form is unsaved and the path really changes. */
export function shouldBlockRouteChange(
  hasDirtyForms: boolean,
  currentPath: string,
  nextPath: string,
): boolean {
  return hasDirtyForms && currentPath !== nextPath;
}

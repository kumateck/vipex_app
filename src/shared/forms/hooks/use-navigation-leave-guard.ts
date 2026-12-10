import { useCallback, useEffect } from 'react';
import { useBlocker } from 'react-router-dom';
import { dirtyFormRegistry } from '../utils/dirty-form-registry';
import { shouldBlockRouteChange } from '../utils/navigation-guard';
import { useHasDirtyForms } from './use-has-dirty-forms';

/**
 * The app's one route blocker (a data router allows only one): it reads the dirty-form registry,
 * so every registered form is covered by in-app links, the sidebar and back/forward, and it warns
 * on tab close or reload through `beforeunload`.
 */
export function useNavigationLeaveGuard() {
  const dirty = useHasDirtyForms();
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    shouldBlockRouteChange(
      dirtyFormRegistry.hasDirtyForms(),
      currentLocation.pathname,
      nextLocation.pathname,
    ),
  );

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  // A save that clears the form while the question is open lets the navigation through.
  useEffect(() => {
    if (blocker.state === 'blocked' && !dirty) blocker.proceed();
  }, [blocker, dirty]);

  const leave = useCallback(() => {
    if (blocker.state === 'blocked') blocker.proceed();
  }, [blocker]);
  const stay = useCallback(() => {
    if (blocker.state === 'blocked') blocker.reset();
  }, [blocker]);

  return { open: blocker.state === 'blocked', leave, stay };
}

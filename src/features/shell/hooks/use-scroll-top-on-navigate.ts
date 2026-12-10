import { useLayoutEffect, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Puts a scroll container back at the top when the route path changes. The shell keeps one
 * scroller for every page, so without this a new page would open at the previous page's position.
 * Search and hash changes on the same page keep the position.
 */
export function useScrollTopOnNavigate(ref: RefObject<HTMLElement | null>) {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const node = ref.current;
    if (node) node.scrollTo({ top: 0, left: 0 });
  }, [pathname, ref]);
}

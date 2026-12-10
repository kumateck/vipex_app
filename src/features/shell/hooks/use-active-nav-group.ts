import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { ShellNavGroup } from '../types';
import {
  groupHoldsPath,
  resolveActiveGroupId,
  type NavGroupFlags,
} from '../utils/build-nav-groups';

type ActiveSelection = { id: string; picked: boolean };

/**
 * The rail group whose menu is shown in the panel. A group the user picked stays.
 * Otherwise the panel stays on its group while that group holds the page, and moves
 * to the page's group when it does not, so a group that appears later (Chats waits
 * for the company modules) still opens on its own routes.
 */
export function useActiveNavGroup(groups: ShellNavGroup[], flags: NavGroupFlags) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [selection, setSelection] = useState<ActiveSelection>({ id: '', picked: false });

  useEffect(() => {
    setSelection((current) => {
      const holdsPage = groupHoldsPath(
        groups.find((group) => group.id === current.id),
        pathname,
      );
      const keepId = current.picked || holdsPage ? current.id : '';
      const id = resolveActiveGroupId(groups, keepId, pathname, flags);
      return id === current.id ? current : { id, picked: false };
    });
  }, [flags, groups, pathname]);

  const selectGroup = useCallback(
    (group: ShellNavGroup) => {
      setSelection({ id: group.id, picked: true });
      if (group.isHelp && !pathname.startsWith('/help')) navigate('/help');
    },
    [navigate, pathname],
  );

  const activeGroup = groups.find((group) => group.id === selection.id) ?? groups[0] ?? null;
  return { activeGroup, selectGroup };
}

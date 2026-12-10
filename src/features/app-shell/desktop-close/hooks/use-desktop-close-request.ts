import { useCallback, useEffect, useState } from 'react';

/**
 * Listens for the desktop shell asking to close the window or quit, and answers it. Does nothing in
 * a browser or in an older desktop shell without the close bridge.
 */
export function useDesktopCloseRequest() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const bridge = typeof window === 'undefined' ? undefined : window.api?.appClose;
    if (!bridge) return;
    return bridge.onRequest(() => setOpen(true));
  }, []);

  const respond = useCallback((decision: 'close' | 'cancel') => {
    setOpen(false);
    window.api?.appClose?.respond(decision);
  }, []);

  const confirmClose = useCallback(() => respond('close'), [respond]);
  const cancelClose = useCallback(() => respond('cancel'), [respond]);

  return { open, confirmClose, cancelClose };
}

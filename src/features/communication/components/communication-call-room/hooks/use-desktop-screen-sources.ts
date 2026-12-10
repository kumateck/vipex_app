import { useEffect, useState } from 'react';
import { desktopScreenShare, type DesktopScreenSource } from '../utils/desktop-screen-sources';

type State =
  | { status: 'unavailable' | 'loading' | 'error' }
  | { status: 'ready'; screens: DesktopScreenSource[]; windows: DesktopScreenSource[] };

/** Loads screen and window previews from the desktop app each time the picker opens. */
export function useDesktopScreenSources(open: boolean) {
  const [state, setState] = useState<State>(() =>
    desktopScreenShare() ? { status: 'loading' } : { status: 'unavailable' },
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const api = desktopScreenShare();
    if (!open || !api) return;
    let cancelled = false;
    setState({ status: 'loading' });
    api
      .listSources()
      .then((sources) => {
        if (cancelled) return;
        setState({
          status: 'ready',
          screens: sources.filter((source) => source.kind === 'screen'),
          windows: sources.filter((source) => source.kind === 'window'),
        });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [open, attempt]);

  const choose = async (source: DesktopScreenSource) => {
    await desktopScreenShare()?.chooseSource(source.id);
  };

  return { state, retry: () => setAttempt((value) => value + 1), choose };
}

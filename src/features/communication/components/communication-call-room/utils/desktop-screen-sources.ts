/** A screen or window the ViPex desktop app can share, with a preview image. */
export type DesktopScreenSource = {
  id: string;
  name: string;
  kind: 'screen' | 'window';
  thumbnail: string;
  icon: string | null;
};

type DesktopScreenShareApi = {
  listSources: () => Promise<DesktopScreenSource[]>;
  chooseSource: (id: string) => Promise<unknown>;
};

/**
 * The in-app source picker from the desktop app's preload script, or null in a browser and in
 * desktop builds that predate it (those keep the operating system's picker).
 */
export function desktopScreenShare(): DesktopScreenShareApi | null {
  if (typeof window === 'undefined') return null;
  const api = (window as { api?: { screenShare?: Partial<DesktopScreenShareApi> } }).api;
  const share = api?.screenShare;
  return share?.listSources && share.chooseSource ? (share as DesktopScreenShareApi) : null;
}

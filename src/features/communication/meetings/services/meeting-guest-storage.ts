const NAME_KEY = 'vipex-meeting-guest-name:v1';
const lobbyKey = (code: string) => `vipex-meeting-lobby:v1:${code}`;

function read(storage: Storage | undefined, key: string) {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function write(storage: Storage | undefined, key: string, value: string | null) {
  try {
    if (value === null) storage?.removeItem(key);
    else storage?.setItem(key, value);
  } catch {
    // Storage can be unavailable (private mode); the flow still works without it.
  }
}

const local = () => (typeof window === 'undefined' ? undefined : window.localStorage);
const session = () => (typeof window === 'undefined' ? undefined : window.sessionStorage);

/** The name a guest typed last time, so they need not retype it. */
export const loadGuestName = () => read(local(), NAME_KEY) ?? '';
export const saveGuestName = (name: string) => write(local(), NAME_KEY, name.trim() || null);

/** A guest's lobby request key for this tab, so a reload keeps their place. */
export const loadLobbyKey = (code: string) => read(session(), lobbyKey(code));
export const saveLobbyKey = (code: string, key: string | null) =>
  write(session(), lobbyKey(code), key);

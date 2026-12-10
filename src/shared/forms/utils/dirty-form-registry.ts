type Listener = () => void;

/**
 * Which mounted forms hold unsaved edits. Each entry carries the dialog scopes it sits in (outer to
 * inner), so a dialog can ask about its own forms while the route guard asks about all of them.
 */
export interface DirtyFormRegistry {
  setDirty: (id: string, dirty: boolean, scopes?: readonly string[]) => void;
  remove: (id: string) => void;
  /** Any dirty form at all, or only those inside the given dialog scope. */
  hasDirtyForms: (scope?: string) => boolean;
  subscribe: (listener: Listener) => () => void;
}

const NO_SCOPES: readonly string[] = [];

export function createDirtyFormRegistry(): DirtyFormRegistry {
  const entries = new Map<string, readonly string[]>();
  const listeners = new Set<Listener>();
  const emit = () => listeners.forEach((listener) => listener());

  return {
    setDirty(id, dirty, scopes = NO_SCOPES) {
      if (!dirty) {
        if (entries.delete(id)) emit();
        return;
      }
      if (entries.get(id) === scopes) return;
      entries.set(id, scopes);
      emit();
    },
    remove(id) {
      if (entries.delete(id)) emit();
    },
    hasDirtyForms(scope) {
      if (scope === undefined) return entries.size > 0;
      for (const scopes of entries.values()) {
        if (scopes.includes(scope)) return true;
      }
      return false;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** The app-wide registry the navigation guard, dialog close guard and desktop close dialog read. */
export const dirtyFormRegistry = createDirtyFormRegistry();

import { useAuthStore } from '@/stores/auth-store';
import type { ComposerAttachment } from '../types/composer.types';
import {
  restorableRecords,
  restoredAttachment,
  toTrayRecord,
  traySignature,
  type TrayRecord,
} from '../utils/tray-records';
import { attachmentStore } from './attachment-store';

const DB_NAME = 'vipex-composer-tray';
const STORE = 'attachments';

let dbPromise: Promise<IDBDatabase> | null = null;
let activeUserId: string | null = null;
let stopSync: (() => void) | null = null;
/** Last written signature and first save time per attachment id. */
const written = new Map<string, { signature: string; savedAt: number }>();

function openDb() {
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open the tray store.'));
  });
  return dbPromise;
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const request = work(db.transaction(STORE, mode).objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Tray store request failed.'));
  });
}

/** Writes new or changed files and deletes the ones that left the tray (sent or removed). */
function sync(items: readonly ComposerAttachment[], userId: string) {
  const present = new Set<string>();
  for (const item of items) {
    present.add(item.id);
    const signature = traySignature(item);
    const previous = written.get(item.id);
    if (previous?.signature === signature) continue;
    const savedAt = previous?.savedAt ?? Date.now();
    written.set(item.id, { signature, savedAt });
    void run('readwrite', (store) => store.put(toTrayRecord(item, userId, savedAt))).catch(
      () => undefined,
    );
  }
  for (const id of [...written.keys()]) {
    if (present.has(id)) continue;
    written.delete(id);
    void run('readwrite', (store) => store.delete(id)).catch(() => undefined);
  }
}

async function restore(userId: string) {
  const records = await run<TrayRecord[]>('readonly', (store) => store.getAll());
  const now = Date.now();
  const keep = restorableRecords(records, userId, now);
  const keepIds = new Set(keep.map((record) => record.id));
  for (const record of records) {
    // Stale files of this user go; other accounts' files stay until they sign out.
    if (record.userId === userId && !keepIds.has(record.id)) {
      void run('readwrite', (store) => store.delete(record.id)).catch(() => undefined);
    }
  }
  if (activeUserId !== userId) return;
  for (const record of keep) {
    written.set(record.id, {
      signature: traySignature(restoredAttachment(record)),
      savedAt: record.savedAt,
    });
  }
  attachmentStore.dispatch({ type: 'restore', items: keep.map(restoredAttachment) });
}

function clearAll() {
  written.clear();
  void run('readwrite', (store) => store.clear()).catch(() => undefined);
}

/**
 * Keeps the signed-in user's composer tray in IndexedDB, so files waiting to be sent (and
 * uploads that already finished) come back after a reload. Signing out clears every saved
 * file; switching accounts empties the in-memory tray first.
 */
export function ensureTrayPersistence(userId: string) {
  if (typeof indexedDB === 'undefined' || !userId || activeUserId === userId) return;
  if (activeUserId) {
    stopSync?.();
    written.clear();
    attachmentStore.dispatch({ type: 'reset' });
  }
  activeUserId = userId;
  stopSync = attachmentStore.subscribe(() => sync(attachmentStore.getSnapshot(), userId));
  void restore(userId)
    .then(() => sync(attachmentStore.getSnapshot(), userId))
    .catch(() => undefined);
}

if (typeof indexedDB !== 'undefined') {
  useAuthStore.subscribe((state, previous) => {
    if (!previous.user || state.user) return;
    stopSync?.();
    stopSync = null;
    activeUserId = null;
    attachmentStore.dispatch({ type: 'reset' });
    clearAll();
  });
}

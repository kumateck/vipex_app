import { describe, expect, mock, test } from 'bun:test';
import { useState } from 'react';
import { act } from 'react-test-renderer';
import { renderHook } from './render-hook';

// Disconnected, so mounting starts no catch-up read (the 15 s fallback never fires here).
const socket = { isConnected: false, notify: () => {} };

// Bun module mocks are process-wide; this module has a single export.
mock.module('@/features/communication/hooks/use-communication-socket', () => ({
  useCommunicationSocket: (options: { onPickupQueueChanged?: () => void }) => {
    socket.notify = () => options.onPickupQueueChanged?.();
    return { isConnected: socket.isConnected };
  },
}));

const { useLivePickupQueue } = await import(
  '@/features/operations/parcel/hooks/use-live-pickup-queue'
);

// Past the scheduler's 100 ms debounce.
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 150)));

async function mountQueue() {
  let refreshes = 0;
  const hook = await renderHook(() => {
    const [search, setSearch] = useState('');
    useLivePickupQueue(() => void refreshes++, true, false, !search);
    return { setSearch };
  });
  return {
    hook,
    get refreshes() {
      return refreshes;
    },
  };
}

describe('useLivePickupQueue with a search', () => {
  test('refreshes on a pickup-queue notice while no search is active', async () => {
    const queue = await mountQueue();
    await act(async () => socket.notify());
    await settle();
    expect(queue.refreshes).toBe(1);
    await queue.hook.unmount();
  });

  test('ignores notices while a search is active and does not replay them', async () => {
    const queue = await mountQueue();
    await act(async () => queue.hook.current.setSearch('GH-123'));
    await act(async () => socket.notify());
    await act(async () => socket.notify());
    await settle();
    expect(queue.refreshes).toBe(0);

    // Clearing the search re-reads through the query change, not through the live hook.
    await act(async () => queue.hook.current.setSearch(''));
    await settle();
    expect(queue.refreshes).toBe(0);

    await act(async () => socket.notify());
    await settle();
    expect(queue.refreshes).toBe(1);
    await queue.hook.unmount();
  });

  test('drops a notice already scheduled when a search starts', async () => {
    const queue = await mountQueue();
    await act(async () => {
      socket.notify();
      queue.hook.current.setSearch('GH-123');
    });
    await settle();
    expect(queue.refreshes).toBe(0);
    await queue.hook.unmount();
  });
});

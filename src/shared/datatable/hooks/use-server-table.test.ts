import { describe, expect, it } from 'bun:test';
import { act } from 'react-test-renderer';
import { renderHook } from '../../../../tests/utils/render-hook';
import { SERVER_SEARCH_DEBOUNCE_MS, useServerTable } from './use-server-table';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('useServerTable search modes', () => {
  it('submit mode never sends typed text until it is submitted', async () => {
    const hook = await renderHook(() => useServerTable({ searchMode: 'submit' }));
    await act(async () => hook.current.setSearch('AO62'));
    await act(async () => {
      await wait(SERVER_SEARCH_DEBOUNCE_MS + 50);
    });
    expect(hook.current.request.search).toBeUndefined();
    expect(hook.current.searchPending).toBe(true);

    await act(async () => hook.current.submitSearch());
    expect(hook.current.request.search).toBe('AO62');
    expect(hook.current.searchPending).toBe(false);

    // Clearing the box shows the full list again without another submit.
    await act(async () => hook.current.setSearch(''));
    expect(hook.current.request.search).toBeUndefined();
    await hook.unmount();
  });

  it('debounced mode sends the search after typing stops', async () => {
    const hook = await renderHook(() => useServerTable());
    await act(async () => hook.current.setSearch('ama'));
    expect(hook.current.request.search).toBeUndefined();
    await act(async () => {
      await wait(SERVER_SEARCH_DEBOUNCE_MS + 50);
    });
    expect(hook.current.request.search).toBe('ama');
    await hook.unmount();
  });
});

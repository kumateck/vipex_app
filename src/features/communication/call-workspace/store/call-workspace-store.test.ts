import { beforeEach, describe, expect, it } from 'bun:test';
import { useCallWorkspaceStore } from './call-workspace-store';

describe('call workspace store', () => {
  beforeEach(() => useCallWorkspaceStore.getState().close());

  it('opens one call, minimizes without dropping it, and closes', () => {
    const { open, minimize, close } = useCallWorkspaceStore.getState();
    open({ callId: 'a', autoJoin: true, answerKey: 'key' });
    minimize(true);
    expect(useCallWorkspaceStore.getState()).toMatchObject({
      active: { callId: 'a', answerKey: 'key' },
      minimized: true,
    });
    close();
    expect(useCallWorkspaceStore.getState()).toMatchObject({ active: null, minimized: false });
  });

  it('ignores a second call while one is live, but reopening the same call shows it', () => {
    const { open, minimize } = useCallWorkspaceStore.getState();
    open({ callId: 'a' });
    open({ callId: 'b' });
    expect(useCallWorkspaceStore.getState().active?.callId).toBe('a');
    minimize(true);
    open({ callId: 'a' });
    expect(useCallWorkspaceStore.getState().minimized).toBe(false);
  });
});

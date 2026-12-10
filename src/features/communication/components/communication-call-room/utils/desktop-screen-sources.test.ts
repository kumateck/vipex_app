import { afterEach, describe, expect, it } from 'bun:test';
import { desktopScreenShare } from './desktop-screen-sources';

const win = globalThis as unknown as { window?: { api?: unknown } };

afterEach(() => {
  delete win.window;
});

describe('desktopScreenShare', () => {
  it('is null in a browser and in desktop builds without the in-app picker', () => {
    win.window = {};
    expect(desktopScreenShare()).toBeNull();
    win.window = { api: { platform: async () => 'darwin' } };
    expect(desktopScreenShare()).toBeNull();
  });

  it('returns the desktop picker when the preload exposes it', () => {
    const screenShare = { listSources: async () => [], chooseSource: async () => ({ ok: true }) };
    win.window = { api: { screenShare } };
    expect(desktopScreenShare()).toBe(screenShare);
  });
});

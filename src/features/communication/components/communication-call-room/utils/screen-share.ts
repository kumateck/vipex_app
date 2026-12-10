import type { ScreenShareCaptureOptions } from 'livekit-client';

export type ScreenSurface = 'monitor' | 'window' | 'browser';

export const SCREEN_SURFACES: ReadonlyArray<{
  value: ScreenSurface;
  label: string;
  description: string;
}> = [
  { value: 'monitor', label: 'Entire screen', description: 'Everything on one display' },
  { value: 'window', label: 'A window', description: 'One app window' },
  { value: 'browser', label: 'A browser tab', description: 'One tab in this browser' },
];

/** The ViPex desktop app exposes `window.api` from its preload script. */
export function isDesktopApp() {
  return typeof window !== 'undefined' && Boolean((window as { api?: unknown }).api);
}

export function canShareScreen() {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getDisplayMedia === 'function'
  );
}

/** Surfaces offered in the picker: the desktop app has no browser tabs to share. */
export function availableSurfaces(desktop = isDesktopApp()) {
  return desktop ? SCREEN_SURFACES.filter((item) => item.value !== 'browser') : SCREEN_SURFACES;
}

/** The browser (or the OS on desktop) still shows its own source picker; this is a hint. */
export function screenShareOptions(surface: ScreenSurface): ScreenShareCaptureOptions {
  return {
    audio: false,
    video: { displaySurface: surface },
    selfBrowserSurface: 'exclude',
    surfaceSwitching: 'include',
    contentHint: 'detail',
  };
}

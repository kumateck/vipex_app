export type CallMediaDevice = 'microphone' | 'camera' | 'screen';

export type CallMediaProblem = {
  device: CallMediaDevice;
  /** The browser or OS refused access; a retry only works after the user allows it. */
  blocked: boolean;
  message: string;
};

const DEVICE_NAMES: Record<CallMediaDevice, string> = {
  microphone: 'Microphone',
  camera: 'Camera',
  screen: 'Screen sharing',
};

function errorName(error: unknown) {
  if (error && typeof error === 'object' && 'name' in error && typeof error.name === 'string')
    return error.name;
  return '';
}

/** Maps a getUserMedia/getDisplayMedia failure to a plain-language notice. */
export function classifyMediaError(error: unknown, device: CallMediaDevice): CallMediaProblem {
  const name = errorName(error);
  const label = DEVICE_NAMES[device];
  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError')
    return {
      device,
      blocked: true,
      message:
        device === 'screen'
          ? 'Screen sharing was blocked. Allow screen recording for this app in your system settings, then try again.'
          : `${label} access is blocked. Allow it in your browser's site settings (or System Settings on the desktop app), then retry.`,
    };
  if (name === 'NotFoundError' || name === 'OverconstrainedError')
    return {
      device,
      blocked: false,
      message:
        device === 'screen'
          ? 'The selected screen or window is unavailable. Choose another source.'
          : `No ${label.toLowerCase()} was found. Connect one or choose another in Call devices.`,
    };
  if (name === 'NotReadableError' || name === 'AbortError')
    return {
      device,
      blocked: false,
      message: `${label} is in use by another app or could not start. Close the other app and retry.`,
    };
  if (name === 'NotSupportedError' || name === 'TypeError')
    return {
      device,
      blocked: false,
      message: `${label} is not available in this browser or on an insecure connection.`,
    };
  return {
    device,
    blocked: false,
    message:
      device === 'screen'
        ? 'Screen sharing could not start. Your call is still connected.'
        : `${label} could not start. Retry, or choose another device.`,
  };
}

/**
 * True for a user closing the browser's own share picker, which is not an error.
 * Chromium reports both a cancelled picker and an OS block as NotAllowedError; only the OS
 * block mentions the system.
 */
export function isShareCancelled(error: unknown) {
  const name = errorName(error);
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  return name === 'AbortError' || (name === 'NotAllowedError' && !message.includes('system'));
}

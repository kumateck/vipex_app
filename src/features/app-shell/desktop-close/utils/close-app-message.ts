export interface CloseAppContext {
  unsavedChanges: boolean;
  callInProgress: boolean;
}

/** What closing the desktop app will drop, in the order the dialog lists it. */
export function describeCloseApp({ unsavedChanges, callInProgress }: CloseAppContext): string {
  const losses: string[] = [];
  if (callInProgress) losses.push('end your call');
  if (unsavedChanges) losses.push('discard your unsaved changes');
  if (losses.length === 0) return 'ViPex will close on this computer.';
  return `Closing ViPex will ${losses.join(' and ')}.`;
}

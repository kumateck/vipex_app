import { describe, expect, it } from 'bun:test';
import { describeCloseApp } from './close-app-message';

describe('describeCloseApp', () => {
  it('names what closing would drop', () => {
    expect(describeCloseApp({ unsavedChanges: false, callInProgress: false })).toBe(
      'ViPex will close on this computer.',
    );
    expect(describeCloseApp({ unsavedChanges: true, callInProgress: false })).toBe(
      'Closing ViPex will discard your unsaved changes.',
    );
    expect(describeCloseApp({ unsavedChanges: true, callInProgress: true })).toBe(
      'Closing ViPex will end your call and discard your unsaved changes.',
    );
  });
});

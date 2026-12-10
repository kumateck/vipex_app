import { describe, expect, it } from 'bun:test';
import { classifyMediaError, isShareCancelled } from './media-error';

const named = (name: string, message = '') => Object.assign(new Error(message), { name });

describe('media errors', () => {
  it('marks a blocked microphone as needing permission', () => {
    const problem = classifyMediaError(named('NotAllowedError'), 'microphone');
    expect(problem).toMatchObject({ device: 'microphone', blocked: true });
    expect(problem.message).toContain('Microphone access is blocked');
  });

  it('explains missing and busy devices without calling them blocked', () => {
    expect(classifyMediaError(named('NotFoundError'), 'camera')).toMatchObject({ blocked: false });
    expect(classifyMediaError(named('NotReadableError'), 'camera').message).toContain('in use');
    expect(classifyMediaError('odd', 'microphone').message).toContain('could not start');
  });

  it('treats a closed share picker as a cancel, but not an OS block', () => {
    expect(isShareCancelled(named('NotAllowedError', 'Permission denied'))).toBe(true);
    expect(isShareCancelled(named('NotAllowedError', 'Permission denied by system'))).toBe(false);
    expect(isShareCancelled(named('AbortError'))).toBe(true);
  });
});

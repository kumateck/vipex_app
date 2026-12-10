import { describe, expect, it } from 'bun:test';
import { newAnswerKey } from './answer-key';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('newAnswerKey', () => {
  it('uses randomUUID when the runtime has it', () => {
    expect(newAnswerKey({ randomUUID: () => 'from-runtime' })).toBe('from-runtime');
  });

  it('builds a version 4 UUID from random bytes', () => {
    const key = newAnswerKey({
      getRandomValues: (array) => {
        if (array instanceof Uint8Array) array.fill(0xff);
        return array;
      },
    });
    expect(key).toMatch(UUID_V4);
  });

  it('still makes a valid key with no crypto at all', () => {
    expect(newAnswerKey({})).toMatch(UUID_V4);
  });
});

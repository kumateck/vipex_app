import { describe, expect, it } from 'bun:test';
import { absoluteMediaUrl } from './media-url';

describe('absoluteMediaUrl', () => {
  it('joins server paths to the API root', () => {
    expect(absoluteMediaUrl('/v1/uploads/object/a.m4a', 'https://api.vipex.test/v1')).toBe(
      'https://api.vipex.test/v1/uploads/object/a.m4a',
    );
    expect(absoluteMediaUrl('/v1/uploads/object/a.png', 'http://10.0.2.2:3000/v1/')).toBe(
      'http://10.0.2.2:3000/v1/uploads/object/a.png',
    );
    expect(absoluteMediaUrl('v1/x.png', 'https://h')).toBe('https://h/v1/x.png');
  });

  it('leaves full addresses and local files alone', () => {
    expect(absoluteMediaUrl('https://cdn.test/a.png', 'https://h/v1')).toBe(
      'https://cdn.test/a.png',
    );
    expect(absoluteMediaUrl('file:///data/a.m4a', 'https://h/v1')).toBe('file:///data/a.m4a');
    expect(absoluteMediaUrl('/v1/a.png', null)).toBe('/v1/a.png');
  });
});

import { describe, expect, test } from 'bun:test';
import { boundedPan, fitImage } from './image-transform';

describe('fitImage', () => {
  test('never enlarges a small image', () => {
    expect(fitImage({ width: 100, height: 50 }, { width: 800, height: 600 }, 0)).toBe(1);
  });
  test('fits the longer side, swapping sides when rotated', () => {
    expect(fitImage({ width: 2000, height: 1000 }, { width: 1000, height: 1000 }, 0)).toBe(0.5);
    expect(fitImage({ width: 2000, height: 1000 }, { width: 1000, height: 1000 }, 90)).toBe(0.5);
    expect(fitImage({ width: 2000, height: 500 }, { width: 1000, height: 400 }, 90)).toBe(0.2);
  });
});

describe('boundedPan', () => {
  test('no pan while the image fits', () => {
    const point = boundedPan(
      { x: 50, y: -50 },
      { width: 400, height: 300 },
      { width: 800, height: 600 },
      1,
      0,
    );
    expect(point).toEqual({ x: 0, y: 0 });
  });
  test('clamps to the zoomed overflow', () => {
    const point = boundedPan(
      { x: 999, y: -999 },
      { width: 1000, height: 1000 },
      { width: 500, height: 500 },
      1,
      0,
    );
    expect(point).toEqual({ x: 250, y: -250 });
  });
});

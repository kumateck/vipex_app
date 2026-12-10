import { describe, expect, it } from 'bun:test';
import { createInterfaceTokens } from './interface-tokens';
import { getStyleClassNames } from './style-recipes';

describe('createInterfaceTokens', () => {
  it('returns the compact defaults that tokens.css declares', () => {
    const tokens = createInterfaceTokens('compact');
    expect(tokens['--control-height']).toBe('1.875rem');
    expect(tokens['--table-cell-y']).toBe('0.375rem');
    expect(tokens['--density-scale']).toBe('1');
  });

  it('makes every size larger in comfortable mode', () => {
    const compact = createInterfaceTokens('compact');
    const comfortable = createInterfaceTokens('comfortable');
    const sizeKeys = Object.keys(compact).filter((key) => compact[key]?.endsWith('rem'));

    expect(sizeKeys.length).toBeGreaterThan(5);
    for (const key of sizeKeys) {
      expect(Number.parseFloat(comfortable[key] ?? '0')).toBeGreaterThan(
        Number.parseFloat(compact[key] ?? '0'),
      );
    }
  });

  it('returns the same keys for both densities', () => {
    expect(Object.keys(createInterfaceTokens('comfortable')).sort()).toEqual(
      Object.keys(createInterfaceTokens('compact')).sort(),
    );
  });
});

describe('getStyleClassNames', () => {
  it('layers the VIPEX style on top of Mira', () => {
    expect(getStyleClassNames('vipex')).toEqual(['style-mira', 'style-vipex']);
  });

  it('uses a single class for the other styles', () => {
    expect(getStyleClassNames('lyra')).toEqual(['style-lyra']);
  });
});

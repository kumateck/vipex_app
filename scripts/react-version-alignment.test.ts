import { describe, expect, it } from 'bun:test';
import rootPackage from '../package.json';
import mobilePackage from '../apps/mobile/package.json';

// React Native requires the exact React version it ships with. react-native and the shared
// src/ code are hoisted to the root node_modules, so the root React must match the mobile pin,
// or the mobile bundle gets two copies of React. See docs/modernization/10-dependency-modernization.md (D-11).
describe('React version alignment', () => {
  const exact = /^\d+\.\d+\.\d+$/;

  it('pins root react and react-dom to an exact version', () => {
    expect(rootPackage.dependencies.react).toMatch(exact);
    expect(rootPackage.dependencies['react-dom']).toMatch(exact);
  });

  it('uses the same React version as the mobile app', () => {
    expect(rootPackage.dependencies.react).toBe(mobilePackage.dependencies.react);
    expect(rootPackage.dependencies['react-dom']).toBe(mobilePackage.dependencies.react);
  });
});

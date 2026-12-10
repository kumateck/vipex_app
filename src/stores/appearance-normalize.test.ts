import { describe, expect, it } from 'bun:test';
import { DEFAULT_APPEARANCE, migrateAppearance, normalizeAppearance } from './appearance-normalize';

describe('normalizeAppearance', () => {
  it('fills defaults for an empty or invalid state', () => {
    expect(normalizeAppearance({})).toEqual(DEFAULT_APPEARANCE);
    expect(
      normalizeAppearance({
        style: 'unknown' as never,
        density: 'huge' as never,
        reduceMotion: 'yes' as never,
        navigationLayout: 'sidebar' as never,
      }),
    ).toEqual(DEFAULT_APPEARANCE);
  });

  it('keeps valid saved values', () => {
    const result = normalizeAppearance({
      theme: 'light',
      style: 'lyra',
      density: 'comfortable',
      reduceMotion: true,
      themeColor: 'teal',
      navigationLayout: 'workspace',
    });
    expect(result.navigationLayout).toBe('workspace');
    expect(result.theme).toBe('light');
    expect(result.style).toBe('lyra');
    expect(result.density).toBe('comfortable');
    expect(result.reduceMotion).toBe(true);
    expect(result.themeColor).toBe('teal');
  });

  it('defaults font sizes and clamps saved ones', () => {
    expect(normalizeAppearance({}).uiFontSize).toBe(12);
    expect(normalizeAppearance({}).headerFontSize).toBe(14);
    const result = normalizeAppearance({ uiFontSize: 30, headerFontSize: 9 });
    expect(result.uiFontSize).toBe(20);
    expect(result.headerFontSize).toBe(12);
  });

  it('maps the legacy shape preset to a radius', () => {
    expect(normalizeAppearance({ shape: 'rounded' }).radius).toBe('large');
  });
});

describe('migrateAppearance', () => {
  it('moves users on the old Mira default to the VIPEX style', () => {
    const migrated = migrateAppearance({ style: 'mira', themeColor: 'blue' }, 2);
    expect(migrated.style).toBe('vipex');
    expect(migrated.themeColor).toBe('blue');
    expect(migrated.density).toBe('compact');
  });

  it('keeps any other explicitly chosen style', () => {
    expect(migrateAppearance({ style: 'nova' }, 2).style).toBe('nova');
  });

  it('does not touch Mira chosen after the v3 migration', () => {
    expect(migrateAppearance({ style: 'mira' }, 3).style).toBe('mira');
  });

  it('handles a missing persisted state', () => {
    expect(migrateAppearance(null, 0)).toEqual(DEFAULT_APPEARANCE);
  });
});

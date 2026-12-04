import { expect, test } from 'bun:test';
import {
  createParcelSearchModeResolver,
  PARCEL_SEARCH_INDEX_CHECK_MS,
  PARCEL_SEARCH_INDEXES,
} from '@/server/features/shipments/parcel-list/parcel-search-index-readiness';

const allValid = PARCEL_SEARCH_INDEXES.length;

function setup(valid: number[], enabled = true) {
  let clock = 0;
  let checks = 0;
  const resolver = createParcelSearchModeResolver({
    countValidIndexes: async () => {
      checks += 1;
      const next = valid.shift();
      if (next === undefined) throw new Error('catalog unavailable');
      return next;
    },
    enabled: () => enabled,
    now: () => clock,
  });
  return {
    resolver,
    advance: (ms: number) => (clock += ms),
    checks: () => checks,
  };
}

test('uses the indexed search only when every index is valid', async () => {
  expect(await setup([allValid]).resolver.resolve()).toBe('indexed');
  expect(await setup([allValid - 1]).resolver.resolve()).toBe('scan');
  expect(await setup([0]).resolver.resolve()).toBe('scan');
});

test('falls back to scan when the catalog check fails', async () => {
  expect(await setup([]).resolver.resolve()).toBe('scan');
});

test('the kill switch keeps scan without reading the catalog', async () => {
  const { resolver, checks } = setup([allValid], false);
  expect(await resolver.resolve()).toBe('scan');
  expect(checks()).toBe(0);
});

test('caches the answer and refreshes it in the background after five minutes', async () => {
  const { resolver, advance, checks } = setup([allValid, 0]);
  expect(await resolver.resolve()).toBe('indexed');
  advance(PARCEL_SEARCH_INDEX_CHECK_MS - 1);
  expect(await resolver.resolve()).toBe('indexed');
  expect(checks()).toBe(1);
  advance(1);
  // The stale answer serves this search while the refresh runs.
  expect(await resolver.resolve()).toBe('indexed');
  await Bun.sleep(0);
  expect(checks()).toBe(2);
  expect(await resolver.resolve()).toBe('scan');
});

test('concurrent first searches share one catalog read', async () => {
  const { resolver, checks } = setup([allValid]);
  const modes = await Promise.all([resolver.resolve(), resolver.resolve(), resolver.resolve()]);
  expect(modes).toEqual(['indexed', 'indexed', 'indexed']);
  expect(checks()).toBe(1);
});

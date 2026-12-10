import { describe, expect, test } from 'bun:test';
import { resolvePersonalAnalyticsScope } from './scope';

const user = { sub: 'user-1', companyId: 'company-1' };

describe('personal analytics scope', () => {
  test('is always the signed-in user in their own company', () => {
    const scope = resolvePersonalAnalyticsScope(user, { from: '2026-12-01', to: '2026-12-07' });
    expect(scope).toMatchObject({ companyId: 'company-1', userId: 'user-1' });
    expect(scope.start.toISOString()).toBe('2026-12-01T00:00:00.000Z');
    expect(scope.until.toISOString()).toBe('2026-12-08T00:00:00.000Z');
  });

  test('ignores any user or company id sent in the query', () => {
    const query = { from: '2026-12-01', to: '2026-12-01', userId: 'other', companyId: 'other' };
    const scope = resolvePersonalAnalyticsScope(user, query);
    expect(scope).toMatchObject({ companyId: 'company-1', userId: 'user-1' });
  });

  test('rejects a missing user context and bad ranges', () => {
    const range = { from: '2026-12-01', to: '2026-12-01' };
    expect(() => resolvePersonalAnalyticsScope({ sub: 'user-1' }, range)).toThrow();
    expect(() => resolvePersonalAnalyticsScope({ companyId: 'company-1' }, range)).toThrow();
    expect(() =>
      resolvePersonalAnalyticsScope(user, { from: '2026-12-05', to: '2026-12-01' }),
    ).toThrow('Choose a date range of 1 to 366 days');
    expect(() =>
      resolvePersonalAnalyticsScope(user, { from: '2025-01-01', to: '2026-12-01' }),
    ).toThrow('Choose a date range of 1 to 366 days');
    expect(() =>
      resolvePersonalAnalyticsScope(user, { from: '2026-02-30', to: '2026-03-01' }),
    ).toThrow('Invalid analytics date');
  });
});

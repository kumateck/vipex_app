import { describe, expect, test } from 'bun:test';
import { Elysia } from 'elysia';
import { resolveDatabasePoolSettings } from '@/db/pool-settings';
import { classifyWorkload, withRequestAdmission } from '@/server/middlewares/request-admission';

describe('performance configuration', () => {
  test('preserves OLTP settings and accepts bounded per-connection timeouts', () => {
    expect(resolveDatabasePoolSettings({})).toMatchObject({
      max: 10,
      connection: { jit: 'off', max_parallel_workers_per_gather: '0' },
    });
    expect(
      resolveDatabasePoolSettings({ DB_POOL_MAX: '7', DB_STATEMENT_TIMEOUT_MS: '2000' }, 'api'),
    ).toMatchObject({ max: 7, connection: { statement_timeout: 2000 } });
    expect(() => resolveDatabasePoolSettings({ DB_POOL_MAX: '0' })).toThrow('DB_POOL_MAX');
    expect(() => resolveDatabasePoolSettings({ DB_LOCK_TIMEOUT_MS: '10x' })).toThrow(
      'DB_LOCK_TIMEOUT_MS',
    );
  });

  test('classifies public submission separately from staff queue and draft completion', () => {
    expect(classifyWorkload('POST', '/v1/self-service/drafts')).toBe('publicSelfService');
    expect(classifyWorkload('GET', '/v1/self-service/drafts')).toBe('other');
    expect(classifyWorkload('POST', '/v1/self-service/drafts/test/complete')).toBe('other');
    expect(classifyWorkload('GET', '/v1/self-service/destinations/branches/')).toBe(
      'publicSelfService',
    );
  });

  test('rejects overflow before its handler and recovers the slot after the response', async () => {
    const entered = Promise.withResolvers<void>();
    const complete = Promise.withResolvers<void>();
    let runs = 0;
    const app = new Elysia()
      .post('/v1/self-service/drafts', async ({ request }) => {
        runs += 1;
        if (new URL(request.url).searchParams.has('fail')) throw new Error('Fixture failure');
        entered.resolve();
        await complete.promise;
        return { ok: true };
      })
      .get('/v1/self-service/drafts', () => ({ ok: true }));
    const handle = withRequestAdmission(app.handle, { publicSelfService: 1, reports: 1, other: 0 });
    const request = (method: string) =>
      handle(new Request('http://localhost/v1/self-service/drafts', { method }));
    const pending = request('POST');
    try {
      await entered.promise;
      const overflow = await request('POST');
      expect(overflow.status).toBe(503);
      expect(overflow.headers.get('retry-after')).toBe('2');
      expect(await overflow.json()).toMatchObject({ error: { code: 'SERVICE_UNAVAILABLE' } });
      expect((await request('GET')).status).toBe(200);
      expect(runs).toBe(1);
    } finally {
      complete.resolve();
      await pending;
    }
    expect((await request('POST')).status).toBe(200);
    expect(runs).toBe(2);
    expect(
      (
        await handle(
          new Request('http://localhost/v1/self-service/drafts?fail', { method: 'POST' }),
        )
      ).status,
    ).toBe(500);
    expect((await request('POST')).status).toBe(200);
  });
});

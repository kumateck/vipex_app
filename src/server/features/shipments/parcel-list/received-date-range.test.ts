import { describe, expect, test } from 'bun:test';
import { PgDialect } from 'drizzle-orm/pg-core';
import { and } from 'drizzle-orm';
import { receivedDateBounds, receivedDateConditions } from './received-date-range';

describe('received date range', () => {
  test('runs from the start of the first day to the end of the last day', () => {
    expect(receivedDateBounds('2026-12-01', '2026-12-10')).toEqual({
      start: new Date('2026-12-01T00:00:00.000Z'),
      end: new Date('2026-12-11T00:00:00.000Z'),
    });
  });

  test('a single day covers that whole day', () => {
    expect(receivedDateBounds('2026-12-05', '2026-12-05')).toEqual({
      start: new Date('2026-12-05T00:00:00.000Z'),
      end: new Date('2026-12-06T00:00:00.000Z'),
    });
  });

  test('either side may be open', () => {
    expect(receivedDateBounds('2026-12-01', null)).toEqual({
      start: new Date('2026-12-01T00:00:00.000Z'),
      end: undefined,
    });
    expect(receivedDateBounds(null, '2026-12-01').start).toBeUndefined();
    expect(receivedDateConditions(null, null)).toEqual([]);
  });

  test('rejects bad dates and reversed ranges', () => {
    expect(() => receivedDateBounds('2026-13-01', null)).toThrow('Received from');
    expect(() => receivedDateBounds(null, '01/12/2026')).toThrow('Received to');
    expect(() => receivedDateBounds('2026-12-10', '2026-12-01')).toThrow('on or before');
  });

  test('compares the effective received date with both bounds', () => {
    const query = new PgDialect().sqlToQuery(
      and(...receivedDateConditions('2026-12-01', '2026-12-10'))!,
    );
    expect(query.sql).toContain('"parcels"."received_at"');
    expect(query.sql).toContain('>=');
    expect(query.sql).toContain('<');
    expect(query.params).toEqual(['2026-12-01T00:00:00.000Z', '2026-12-11T00:00:00.000Z']);
  });
});

import { describe, expect, test } from 'bun:test';
import { compareDiagnostics } from '../../scripts/performance/diagnostics-delta';

const epoch = '2026-12-02T08:00:00.000Z';
const statement = (queryid: string, calls: string, total_ms: string) => ({
  queryid,
  calls,
  total_ms,
  shared_blks_read: '4',
  temp_blks_written: '0',
});
const capture = (collectedAt: string) => ({
  database: [
    {
      collected_at: collectedAt,
      database_oid: '16390',
      version: 'PostgreSQL fixture',
      server_started_at: epoch,
      stats_reset: null as string | null,
      xact_commit: '9007199254740993',
      xact_rollback: '0',
      blks_read: '20',
      blks_hit: '10000',
      temp_files: '0',
      temp_bytes: '0',
      deadlocks: '0',
    },
  ],
  activity: [{ wait_type: 'Lock', connections: 2 }],
  statements: [statement('-1', '10', '13.5'), statement('10', '3', '4.5')],
  statementEpoch: { stats_reset: epoch, dealloc: '1' },
});

describe('production diagnostic intervals', () => {
  const snapshots = () =>
    [capture('2026-12-02T17:10:00.000Z'), capture('2026-12-02T17:15:00.000Z')] as const;

  test('ranks only matched SQL statement deltas and preserves exact bigint counters', () => {
    const [start, end] = snapshots();
    end.database[0]!.xact_commit = '9007199254741293';
    end.statements = [statement('2', '101', '9999'), statement('-1', '12', '53.5')];
    expect(compareDiagnostics(start, end)).toMatchObject({
      interval: { seconds: 300 },
      deltas: { xact_commit: '300' },
      transactionsPerSecond: 1,
      databaseLockWaitersAtEnd: 2,
      statements: {
        status: 'available',
        queryIdsInBothSnapshots: 1,
        startOnly: 1,
        endOnly: 1,
        ranked: [{ queryid: '-1', calls: '2', executionMs: 40, meanExecutionMs: 20 }],
      },
    });
  });

  test('suppresses SQL rankings when extension entries are evicted or statistics reset', () => {
    const [start, end] = snapshots();
    end.statementEpoch.dealloc = '2';
    expect(compareDiagnostics(start, end).statements).toMatchObject({ status: 'unavailable' });
    end.statementEpoch.dealloc = '1';
    end.statementEpoch.stats_reset = '2026-12-02T17:12:00.000Z';
    expect(compareDiagnostics(start, end).statements).toMatchObject({ status: 'unavailable' });
  });

  test('rejects changed database identity, reversed timestamps and decreasing counters', () => {
    const [start, end] = snapshots();
    expect(() => compareDiagnostics(end, start)).toThrow('start snapshot before');
    end.database[0]!.database_oid = '99999';
    expect(() => compareDiagnostics(start, end)).toThrow('Database identity');
    end.database[0]!.database_oid = '16390';
    end.database[0]!.blks_hit = '9';
    expect(() => compareDiagnostics(start, end)).toThrow('Database counter decreased');
  });
});

import { z } from 'zod';

const timestamp = z.string().datetime({ offset: true });
const counter = z.union([z.string().regex(/^\d+$/), z.number().int().nonnegative()]);
const milliseconds = z.union([
  z
    .string()
    .regex(/^\d+(\.\d+)?$/)
    .transform(Number),
  z.number().nonnegative(),
]);
const databaseCounterNames = [
  'xact_commit',
  'xact_rollback',
  'blks_read',
  'blks_hit',
  'temp_files',
  'temp_bytes',
  'deadlocks',
] as const;

const snapshot = z.object({
  database: z.tuple([
    z.object({
      collected_at: timestamp,
      database_oid: counter,
      version: z.string(),
      server_started_at: timestamp,
      stats_reset: timestamp.nullable(),
      xact_commit: counter,
      xact_rollback: counter,
      blks_read: counter,
      blks_hit: counter,
      temp_files: counter,
      temp_bytes: counter,
      deadlocks: counter,
    }),
  ]),
  activity: z.array(
    z.object({
      wait_type: z.string(),
      connections: z.number().int().nonnegative(),
    }),
  ),
  statements: z
    .array(
      z.object({
        queryid: z.string().regex(/^-?\d{1,19}$/),
        calls: counter,
        total_ms: milliseconds,
        shared_blks_read: counter,
        temp_blks_written: counter,
      }),
    )
    .nullable(),
  statementEpoch: z.object({ stats_reset: timestamp.nullable(), dealloc: counter }).nullable(),
});

type Snapshot = z.infer<typeof snapshot>;
const round = (value: number) => Number(value.toFixed(2));

function compareStatements(start: Snapshot, end: Snapshot) {
  const before = start.statementEpoch;
  const after = end.statementEpoch;
  if (!start.statements || !end.statements || !before?.stats_reset || !after?.stats_reset) {
    return {
      status: 'unavailable',
      reason: 'Statement totals or their reset metadata are unavailable.',
    } as const;
  }
  if (
    before.stats_reset !== after.stats_reset ||
    BigInt(before.dealloc) !== BigInt(after.dealloc)
  ) {
    return {
      status: 'unavailable',
      reason: 'Statement statistics reset or entries were evicted during the interval.',
    } as const;
  }

  const prior = new Map(start.statements.map((row) => [row.queryid, row]));
  const current = new Map(end.statements.map((row) => [row.queryid, row]));
  if (prior.size !== start.statements.length || current.size !== end.statements.length) {
    throw new Error('Statement capture contains duplicate query identifiers.');
  }
  let common = 0;
  let decreased = 0;
  const ranked = end.statements
    .flatMap((row) => {
      const original = prior.get(row.queryid);
      if (!original) return [];
      common += 1;
      const calls = BigInt(row.calls) - BigInt(original.calls);
      const elapsed = row.total_ms - original.total_ms;
      const read = BigInt(row.shared_blks_read) - BigInt(original.shared_blks_read);
      const temp = BigInt(row.temp_blks_written) - BigInt(original.temp_blks_written);
      if (calls < 0n || elapsed < 0 || read < 0n || temp < 0n) {
        decreased += 1;
        return [];
      }
      if (calls === 0n) return [];
      return [
        {
          queryid: row.queryid,
          calls: String(calls),
          executionMs: round(elapsed),
          meanExecutionMs: round(elapsed / Number(calls)),
          sharedBlocksRead: String(read),
          tempBlocksWritten: String(temp),
        },
      ];
    })
    .sort((a, b) => b.executionMs - a.executionMs);

  return {
    status: 'available',
    queryIdsInBothSnapshots: common,
    startOnly: prior.size - common,
    endOnly: current.size - common,
    skippedDecreasedCounters: decreased,
    ranked: ranked.slice(0, 20),
  } as const;
}

export function compareDiagnostics(startData: unknown, endData: unknown) {
  const start = snapshot.parse(startData);
  const end = snapshot.parse(endData);
  const [before] = start.database;
  const [after] = end.database;
  const seconds = (Date.parse(after.collected_at) - Date.parse(before.collected_at)) / 1000;
  if (!(seconds > 0)) throw new Error('Capture the start snapshot before the end snapshot.');
  if (
    String(before.database_oid) !== String(after.database_oid) ||
    before.version !== after.version ||
    before.server_started_at !== after.server_started_at ||
    before.stats_reset !== after.stats_reset
  ) {
    throw new Error('Database identity, server start time, or statistics reset time changed.');
  }

  const deltas = Object.fromEntries(
    databaseCounterNames.map((key) => {
      const delta = BigInt(after[key]) - BigInt(before[key]);
      if (delta < 0n) throw new Error(`Database counter decreased: ${key}.`);
      return [key, String(delta)];
    }),
  );
  return {
    interval: { start: before.collected_at, end: after.collected_at, seconds },
    deltas,
    transactionsPerSecond: round(
      (Number(deltas.xact_commit) + Number(deltas.xact_rollback)) / seconds,
    ),
    databaseLockWaitersAtEnd: end.activity
      .filter((row) => row.wait_type === 'Lock')
      .reduce((sum, row) => sum + row.connections, 0),
    statements: compareStatements(start, end),
  };
}

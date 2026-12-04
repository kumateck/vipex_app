import { drizzle } from 'drizzle-orm/postgres-js';
import type postgres from 'postgres';
import { closeSql, sql } from '@/db/config';
import { ParcelStatus } from '@/db/schemas';
import { listParcelsRepo } from '@/server/features/shipments/parcel-repositories/parcel-list.repository';
import type { ListParcelsParams } from '@/server/features/shipments/parcel-repositories/parcel-repository.types';
import { parcelSearchMode } from '@/server/features/shipments/parcel-list/parcel-search-index-readiness';
import { createParcelBenchmarkFixture } from './parcel-benchmark-fixture';
import { buildSearchIndexes, dropSearchIndexes } from './parcel-search-index-trial';

if (
  process.env.NODE_ENV !== 'test' ||
  process.env.DATABASE_URL !== 'postgres:///vipex_parcel_perf_local' ||
  process.env.TEST_DATABASE_URL !== process.env.DATABASE_URL ||
  !/^\/(?:private\/)?tmp\//.test(process.env.PGHOST ?? '')
)
  throw new Error('Use the dedicated vipex_parcel_perf_local database on a temporary Unix socket');

const parcelCount = Number(process.env.PERFORMANCE_PARCEL_ROWS ?? 50000);
const samples = Number(process.env.PERFORMANCE_PARCEL_SAMPLES ?? 20);
if (
  !Number.isInteger(parcelCount) ||
  parcelCount < 1000 ||
  parcelCount > 300000 ||
  !Number.isInteger(samples) ||
  samples < 5 ||
  samples > 50
)
  throw new Error('Invalid benchmark size');

type Statement = { text: string; parameters: unknown[] };
type Plan = {
  'Node Type': string;
  'Relation Name'?: string;
  'Index Name'?: string;
  'Actual Rows': number;
  'Actual Loops': number;
  'Rows Removed by Filter'?: number;
  'Shared Hit Blocks': number;
  'Shared Read Blocks': number;
  Plans?: Plan[];
};
type Explain = { Plan: Plan; 'Planning Time': number; 'Execution Time': number };

function planOperations(root: Plan): Array<{
  node: string;
  relation?: string;
  index?: string;
  rows: number;
  loops: number;
  filtered: number;
}> {
  return [
    {
      node: root['Node Type'],
      relation: root['Relation Name'],
      index: root['Index Name'],
      rows: root['Actual Rows'],
      loops: root['Actual Loops'],
      filtered: root['Rows Removed by Filter'] ?? 0,
    },
    ...(root.Plans ?? []).flatMap(planOperations),
  ];
}

async function explain(statement: Statement) {
  const rows = await sql.unsafe<Array<{ 'QUERY PLAN': Explain[] }>>(
    `explain (analyze, buffers, format json) ${statement.text}`,
    statement.parameters as postgres.ParameterOrJSON<never>[],
  );
  const result = rows[0]?.['QUERY PLAN'][0];
  if (!result) throw new Error('No query plan returned');
  return {
    executionMs: result['Execution Time'],
    planningMs: result['Planning Time'],
    sharedHitBlocks: result.Plan['Shared Hit Blocks'],
    sharedReadBlocks: result.Plan['Shared Read Blocks'],
    operations: planOperations(result.Plan).filter(({ relation, index }) => relation || index),
  };
}

const fixture = await createParcelBenchmarkFixture(parcelCount);
try {
  const base: ListParcelsParams = {
    companyId: fixture.companyId,
    destinationId: fixture.branchId,
    status: ParcelStatus.AWAITING_PICKUP,
    limit: 20,
    offset: 0,
  };
  const scenarios: Record<string, ListParcelsParams> = {
    awaitingPickup: base,
    exactBooking: { ...base, parcelCode: 'BENCH-255' },
    exactTracking: { ...base, parcelCode: 'BENCH-TRACK-255' },
    exactReturnTag: { ...base, parcelCode: fixture.returnTag.toLowerCase() },
    nameSearch: { ...base, search: 'Synthetic Dispatch' },
    cashierCollection: { ...base, cashierCollectionRequired: true, storageFeePerDayPsw: 100 },
    // Super Search shape: the whole company, no branch or status filter.
    companyNameSearch: {
      companyId: fixture.companyId,
      search: 'Synthetic Dispatch',
      limit: 20,
      offset: 0,
    },
    companyCodeSearch: { companyId: fixture.companyId, search: 'TRACK-4999', limit: 20, offset: 0 },
  };
  async function measure() {
    const results: Record<string, unknown> = {};
    const signatures: Record<string, string> = {};
    for (const [name, filters] of Object.entries(scenarios)) {
      const statements: Statement[] = [];
      const traced = drizzle(sql, {
        logger: {
          logQuery(text, parameters) {
            statements.push({ text, parameters });
          },
        },
      });
      const firstPage = await listParcelsRepo(filters, traced);
      if (
        (name.startsWith('exact') && firstPage.totalRecords !== 1) ||
        (name === 'nameSearch' && !firstPage.totalRecords)
      )
        throw new Error(`Bad ${name} fixture`);
      signatures[name] = JSON.stringify([
        firstPage.totalRecords,
        firstPage.data.map(({ id }) => id),
      ]);
      const timings: number[] = [];
      for (let i = 0; i < samples; i++) {
        const start = performance.now();
        await listParcelsRepo(filters);
        timings.push(performance.now() - start);
      }
      timings.sort((a, b) => a - b);
      const count = statements.find(({ text }) => text.startsWith('select count('));
      const projection = statements.find((entry) => entry !== count);
      if (!count || !projection || statements.length !== 2)
        throw new Error('Unexpected parcel-list statement count');
      results[name] = {
        totalRecords: firstPage.totalRecords,
        pageSize: firstPage.data.length,
        p50Ms: Number(timings[Math.ceil(samples * 0.5) - 1]!.toFixed(2)),
        p95Ms: Number(timings[Math.ceil(samples * 0.95) - 1]!.toFixed(2)),
        count: await explain(count),
        projection: await explain(projection),
      };
    }
    return { results, signatures };
  }

  const baseline = await measure();
  let candidate: Record<string, unknown> | undefined;
  let candidateIndexBytes: number | undefined;
  if (process.env.PERFORMANCE_TRY_PARCEL_LIST_INDEX === '1') {
    await sql.unsafe(`
      create index bench_parcels_destination_queue_order on parcels
      (company_id, destination_id, status, created_at, id) where not is_deleted
    `);
    try {
      const [index] = await sql<{ bytes: number }[]>`
        select pg_relation_size('bench_parcels_destination_queue_order')::int as bytes
      `;
      candidateIndexBytes = index?.bytes;
      const trial = await measure();
      if (JSON.stringify(baseline.signatures) !== JSON.stringify(trial.signatures)) {
        throw new Error('Candidate changed page order or record totals');
      }
      candidate = trial.results;
    } finally {
      await sql.unsafe('drop index bench_parcels_destination_queue_order');
    }
  }
  let searchIndexTrial: Record<string, unknown> | undefined;
  if (process.env.PERFORMANCE_TRY_SEARCH_INDEXES === '1') {
    await buildSearchIndexes();
    try {
      parcelSearchMode.reset();
      if ((await parcelSearchMode.resolve()) !== 'indexed') {
        throw new Error('Search indexes were built but the indexed search was not selected');
      }
      const trial = await measure();
      if (JSON.stringify(baseline.signatures) !== JSON.stringify(trial.signatures)) {
        throw new Error('Indexed search changed page order or record totals');
      }
      searchIndexTrial = trial.results;
    } finally {
      await dropSearchIndexes();
      parcelSearchMode.reset();
    }
  }
  console.log(
    JSON.stringify(
      {
        syntheticParcels: parcelCount,
        samples,
        results: baseline.results,
        candidate,
        candidateIndexBytes,
        searchIndexTrial,
      },
      null,
      2,
    ),
  );
} finally {
  await fixture.cleanup();
  await closeSql();
}

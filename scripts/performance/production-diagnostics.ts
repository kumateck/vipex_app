import postgres from 'postgres';

const url = process.env.VIPEX_DIAGNOSTICS_DATABASE_URL;
if (!url)
  throw new Error('Set VIPEX_DIAGNOSTICS_DATABASE_URL to the approved read-only connection');
const diagnostic = postgres(url, {
  max: 1,
  connect_timeout: 5,
  connection: { application_name: 'vipex-diagnostics', default_transaction_read_only: true },
});

async function collect() {
  const result = await diagnostic.begin('read only', async (tx) => {
    await tx.unsafe("set local statement_timeout = '3s'; set local lock_timeout = '500ms'");
    const database = await tx.unsafe(`
      select clock_timestamp() as collected_at, datid::text as database_oid,
        current_setting('server_version') as version,
        pg_postmaster_start_time() as server_started_at,
        numbackends, xact_commit, xact_rollback, blks_read, blks_hit, temp_files,
        temp_bytes, deadlocks, blk_read_time, blk_write_time, stats_reset
      from pg_stat_database where datname = current_database()
    `);
    const activity = await tx.unsafe(`
      select coalesce(state, 'unavailable') as state, coalesce(wait_event_type, 'none') as wait_type,
        count(*)::int as connections,
        extract(epoch from max(clock_timestamp() - xact_start))::int as oldest_transaction_seconds
      from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid()
      group by 1, 2 order by connections desc
    `);
    const tables = await tx.unsafe(`
      select relname, n_live_tup, n_dead_tup, seq_scan, seq_tup_read, idx_scan,
        last_autovacuum, last_autoanalyze, pg_total_relation_size(relid) as total_bytes
      from pg_stat_user_tables where schemaname = 'public'
      order by pg_total_relation_size(relid) desc limit 20
    `);
    const [extension] = await tx.unsafe(`
      select n.nspname as extension_schema, current_setting('shared_preload_libraries') as loaded
      from pg_extension e join pg_namespace n on n.oid = e.extnamespace
      where e.extname = 'pg_stat_statements'
    `);
    let statements = null;
    let statementEpoch = null;
    let statementsAvailability = 'extension or shared preload unavailable';
    if (
      extension?.loaded
        ?.split(',')
        .some((library: string) => library.trim() === 'pg_stat_statements')
    ) {
      try {
        const namespace = '"' + String(extension.extension_schema).replaceAll('"', '""') + '"';
        statements = await tx.savepoint((subtransaction) =>
          subtransaction.unsafe(`
          select queryid::text, sum(calls)::text as calls,
            round(sum(total_exec_time)::numeric, 1) as total_ms,
            round((sum(total_exec_time) / nullif(sum(calls), 0))::numeric, 2) as mean_ms,
            sum(rows)::text as rows, sum(shared_blks_hit)::text as shared_blks_hit,
            sum(shared_blks_read)::text as shared_blks_read,
            sum(temp_blks_written)::text as temp_blks_written,
            round(sum(total_plan_time)::numeric, 1) as total_plan_ms
          from ${namespace}.pg_stat_statements
          where dbid = (select oid from pg_database where datname = current_database())
          and queryid is not null
          group by queryid
          order by sum(total_exec_time) desc, queryid limit 100
        `),
        );
        statementsAvailability = 'available for visible roles';
        // Older versions can expose statement totals without an epoch view.
        statementEpoch = await tx
          .savepoint(async (snapshot) => {
            const [epoch] = await snapshot.unsafe(`
              select stats_reset, dealloc::text from ${namespace}.pg_stat_statements_info
            `);
            return epoch ?? null;
          })
          .catch(() => null);
      } catch {
        statementsAvailability = 'statement statistics inaccessible or unsupported on this server';
      }
    }
    const plans =
      process.env.VIPEX_DIAGNOSTICS_EXPLAIN === '1'
        ? await tx
            .savepoint(async (snapshot) => ({
              draftQueue: await snapshot.unsafe(`
            explain (format json, costs on)
            select * from public.self_service_booking_drafts
            where company_id = 'synthetic-company' and branch_id = 'synthetic-branch'
              and status in (0, 1) and expires_at > timezone('UTC', now())
            order by created_at
          `),
              draftCleanupSelection: await snapshot.unsafe(`
            explain (format json, costs on)
            select id from public.self_service_booking_drafts
            where status = 0 and expires_at <= timezone('UTC', now())
            order by expires_at limit 250 for update skip locked
          `),
            }))
            .catch(() => null)
        : null;
    return {
      database,
      activity,
      tables,
      statementsAvailability,
      statements,
      statementEpoch,
      plans,
    };
  });
  console.log(JSON.stringify(result, null, 2));
}

try {
  await collect();
} catch (error) {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  console.error(
    /^[A-Z0-9_]{3,30}$/.test(code) ? `Diagnostics failed (${code})` : 'Diagnostics failed',
  );
  process.exitCode = 1;
} finally {
  await diagnostic.end({ timeout: 2 });
}

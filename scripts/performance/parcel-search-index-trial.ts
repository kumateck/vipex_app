import { sql } from '@/db/config';

// Reuses the staged ops SQL so the benchmark measures exactly the indexes operators will build.
const opsFile = (name: string) =>
  Bun.file(new URL(`../../ops/performance/${name}`, import.meta.url)).text();

async function runStatements(file: string, pattern: RegExp) {
  const statements = (await opsFile(file)).match(pattern) ?? [];
  if (!statements.length) throw new Error(`No statements found in ${file}`);
  // Each statement runs on its own: concurrent index builds cannot share a transaction.
  for (const statement of statements) await sql.unsafe(statement);
}

const createStatements = /^CREATE (?:EXTENSION|INDEX)[\s\S]*?;$/gm;

export async function buildSearchIndexes() {
  await runStatements('parcel-search-trigram-phase1-customers.sql', createStatements);
  await runStatements('parcel-search-trigram-phase2-parcels.sql', createStatements);
  await sql.unsafe('analyze customers; analyze parcels');
}

export async function dropSearchIndexes() {
  await runStatements('parcel-search-trigram-rollback.sql', /^DROP INDEX[\s\S]*?;$/gm);
}

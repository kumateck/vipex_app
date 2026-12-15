import { and, eq, inArray } from 'drizzle-orm';
import { branches, locations, users, warehouses } from '@/db/schemas';
import type { EvidenceTransaction } from './register';

const directories = { users, branches, locations, warehouses };
type Directory = keyof typeof directories;

function nameField(key: string) {
  if (key === 'voidedBy') return { directory: 'users', name: 'voidedByName' } as const;
  if (key.endsWith('UserId')) {
    return { directory: 'users', name: key.replace(/UserId$/, 'Name') } as const;
  }
  const directory = /(?:^branch|Branch)Id$/.test(key)
    ? 'branches'
    : /(?:^location|Location)Id$/.test(key)
      ? 'locations'
      : /(?:^warehouse|Warehouse)Id$/.test(key)
        ? 'warehouses'
        : null;
  return directory ? ({ directory, name: key.replace(/Id$/, 'Name') } as const) : null;
}

/** Resolve each directory once for the loaded page or export, in the register snapshot. */
export async function evidenceNames(
  tx: EvidenceTransaction,
  companyId: string,
  columns: readonly string[],
  rows: Record<string, unknown>[],
) {
  const ids = new Map<Directory, Set<string>>();
  const fields = columns.flatMap((key) => {
    const field = nameField(key);
    if (!field) return [];
    const values = ids.get(field.directory) ?? new Set<string>();
    for (const row of rows) {
      const value = row[key];
      if (typeof value === 'string' && value) values.add(value);
    }
    if (values.size) ids.set(field.directory, values);
    return [{ key, ...field }];
  });

  const names = new Map<Directory, Map<string, string>>();
  await Promise.all(
    Array.from(ids, async ([directory, values]) => {
      const table = directories[directory];
      const records = await tx
        .select({ id: table.id, name: 'fullname' in table ? table.fullname : table.name })
        .from(table)
        .where(and(eq(table.companyId, companyId), inArray(table.id, [...values])));
      names.set(directory, new Map(records.map(({ id, name }) => [id, name.trim()])));
    }),
  );

  for (const row of rows) {
    for (const { key, directory, name } of fields) {
      const id = row[key];
      row[name] = typeof id === 'string' ? names.get(directory)?.get(id) || null : null;
    }
  }
  return columns.map((key) => nameField(key)?.name ?? key);
}

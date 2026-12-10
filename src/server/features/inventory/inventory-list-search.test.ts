import { describe, expect, test } from 'bun:test';
import { and, eq, type SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { stockCountSessions, stockLots, stockReservations } from '@/db/schemas/inventory';
import {
  stockCountSessionsSearch,
  stockLotsSearch,
  stockReservationsSearch,
} from './inventory-list-search';

const dialect = new PgDialect();
const COMPANY = 'company_a';
const toQuery = (condition: SQL | null) => dialect.sqlToQuery(condition!);

describe('inventory list search', () => {
  test('blank search adds no condition', () => {
    expect(stockLotsSearch(COMPANY, '')).toBeNull();
    expect(stockCountSessionsSearch(COMPANY, null)).toBeNull();
    expect(stockReservationsSearch(COMPANY, '   ')).toBeNull();
  });

  test('lots match batch numbers, product name or SKU and location name', () => {
    const query = toQuery(stockLotsSearch(COMPANY, 'B-12'));
    for (const fragment of [
      '"stock_lots"."batch_number" ilike',
      '"stock_lots"."supplier_batch_number" ilike',
      '"stock_lots"."product_id" = any(array(',
      '"products"."sku" ilike',
      '"stock_lots"."location_id" = any(array(',
      '"inventory_locations"."is_deleted" = false',
    ]) {
      expect(query.sql).toContain(fragment);
    }
    expect(query.params).toContain('%B-12%');
  });

  test('count sessions match session number, notes and location name', () => {
    const query = toQuery(stockCountSessionsSearch(COMPANY, 'CS-4'));
    expect(query.sql).toContain('"stock_count_sessions"."session_no" ilike');
    expect(query.sql).toContain('"stock_count_sessions"."notes" ilike');
    expect(query.sql).toContain('"stock_count_sessions"."location_id" = any(array(');
  });

  test('reservations match notes, product and requester location', () => {
    const query = toQuery(stockReservationsSearch(COMPANY, 'gloves'));
    expect(query.sql).toContain('"stock_reservations"."notes" ilike');
    expect(query.sql).toContain('"stock_reservations"."product_id" = any(array(');
    expect(query.sql).toContain('"stock_reservations"."requester_location_id" = any(array(');
  });

  test('product and location lookups are limited to the caller company', () => {
    for (const [table, condition] of [
      [stockLots, stockLotsSearch(COMPANY, 'x')],
      [stockCountSessions, stockCountSessionsSearch(COMPANY, 'x')],
      [stockReservations, stockReservationsSearch(COMPANY, 'x')],
    ] as const) {
      const query = dialect.sqlToQuery(and(eq(table.companyId, COMPANY), condition!)!);
      expect(query.params[0]).toBe(COMPANY);
      // Every related lookup binds the same company id; none reads another company's rows.
      const lookups =
        query.sql.match(/"(products|inventory_locations)"\."company_id" = \$\d+/g) ?? [];
      expect(lookups.length).toBeGreaterThan(0);
      for (const lookup of lookups) {
        const index = Number(lookup.split('$')[1]) - 1;
        expect(query.params[index]).toBe(COMPANY);
      }
      expect(query.sql).not.toContain("'x'");
    }
  });
});

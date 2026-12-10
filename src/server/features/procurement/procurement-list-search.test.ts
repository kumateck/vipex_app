import { describe, expect, test } from 'bun:test';
import { PgDialect } from 'drizzle-orm/pg-core';
import { demandConsolidationsWhere, goodsReceiptsWhere } from './procurement-list-search';

const dialect = new PgDialect();
const COMPANY = 'company_a';

describe('goods receipts list search', () => {
  test('without search keeps only company and purchase order scope', () => {
    const query = dialect.sqlToQuery(
      goodsReceiptsWhere({ companyId: COMPANY, purchaseOrderId: 'po_1', search: '  ' }),
    );
    expect(query.sql).toContain('"procurement_goods_receipts"."company_id" = $1');
    expect(query.sql).toContain('"procurement_goods_receipts"."purchase_order_id" = $2');
    expect(query.sql).not.toContain('ilike');
    expect(query.params).toEqual([COMPANY, 'po_1']);
  });

  test('matches receipt number, note, PO number and supplier name inside the company', () => {
    const query = dialect.sqlToQuery(goodsReceiptsWhere({ companyId: COMPANY, search: 'GRN 7' }));
    for (const fragment of [
      '"procurement_goods_receipts"."receipt_no" ilike',
      '"procurement_goods_receipts"."note" ilike',
      '"procurement_purchase_orders"."po_no" ilike',
      '"procurement_suppliers"."name" ilike',
      '"procurement_purchase_orders"."company_id" =',
      '"procurement_suppliers"."company_id" =',
    ]) {
      expect(query.sql).toContain(fragment);
    }
    // The outer company condition still applies alongside the search.
    expect(query.sql.startsWith('("procurement_goods_receipts"."company_id" = $1 and')).toBe(true);
    // The term is bound, never inlined.
    expect(query.sql).not.toContain('GRN 7');
    expect(query.params).toContain('%GRN 7%');
    expect(query.params.filter((value) => value === COMPANY).length).toBe(3);
  });
});

describe('demand consolidations list search', () => {
  test('without search keeps only company scope', () => {
    const query = dialect.sqlToQuery(demandConsolidationsWhere({ companyId: COMPANY }));
    expect(query.sql).toBe('"procurement_demand_consolidations"."company_id" = $1');
    expect(query.params).toEqual([COMPANY]);
  });

  test('matches number, note, locations and consolidated demands inside the company', () => {
    const query = dialect.sqlToQuery(
      demandConsolidationsWhere({ companyId: COMPANY, search: 'tyre_%' }),
    );
    for (const fragment of [
      '"procurement_demand_consolidations"."consolidation_no" ilike',
      '"procurement_demand_consolidations"."note" ilike',
      '"procurement_demand_consolidations"."source_root_location_id" = any(',
      '"procurement_demand_consolidations"."target_main_store_location_id" = any(',
      '"inventory_locations"."company_id" =',
      '"procurement_demands"."item_name" ilike',
      '"procurement_demands"."company_id" =',
    ]) {
      expect(query.sql).toContain(fragment);
    }
    expect(query.params).toContain('%tyre\\_\\%%');
  });
});

import { sql } from 'drizzle-orm';
import { PermissionKeys } from '@/shared/permissions/constants';
import { branchIs, stamp, within } from '../sql';
import type { CatalogReportDefinition, CatalogScope } from '../types';

const productColumns = sql`
  pr.sku, pr.name AS "productName", pc.name AS "categoryName",
  pr.unit_of_measure::int AS "unit", pr.min_stock_level::float8 AS "minStockLevel"`;

/** On-hand quantity per product and inventory location (branch from the location). */
function stockLevels(scope: CatalogScope, lowOnly = false) {
  return sql`
    SELECT ${productColumns}, l.name AS "locationName", l.location_type::int AS "locationType",
      b.name AS "branchName", sl.quantity::float8 AS "quantity",
      ${stamp(sql`sl.updated_at`)} AS "updatedAt"
    FROM stock_levels sl
    JOIN products pr ON pr.id = sl.product_id AND pr.is_deleted = false
    LEFT JOIN product_categories pc ON pc.id = pr.category_id
    JOIN inventory_locations l ON l.id = sl.location_id AND l.is_deleted = false
    LEFT JOIN branches b ON b.id = l.branch_id
    WHERE sl.company_id = ${scope.companyId} ${branchIs(sql`l.branch_id`, scope)}
      ${lowOnly ? sql` AND sl.quantity < pr.min_stock_level` : sql``}
    ORDER BY pr.name, b.name, l.name`;
}

/** Every product with its on-hand total in the branch (or company). */
function productList(scope: CatalogScope) {
  return sql`
    SELECT ${productColumns}, pr.is_recoverable AS "isRecoverable",
      coalesce(sum(sl.quantity) FILTER (WHERE l.id IS NOT NULL), 0)::float8 AS "onHand",
      count(DISTINCT l.id)::int AS "locations", ${stamp(sql`pr.created_at`)} AS "createdAt"
    FROM products pr
    LEFT JOIN product_categories pc ON pc.id = pr.category_id
    LEFT JOIN stock_levels sl ON sl.product_id = pr.id
    LEFT JOIN inventory_locations l ON l.id = sl.location_id AND l.is_deleted = false
      ${branchIs(sql`l.branch_id`, scope)}
    WHERE pr.company_id = ${scope.companyId} AND pr.is_deleted = false
    GROUP BY pr.id, pc.name
    ORDER BY pr.name, pr.id`;
}

/** Stock movements in the range (receipts, issues, adjustments, transfers). */
function movements(scope: CatalogScope) {
  return sql`
    SELECT ${stamp(sql`m.created_at`)} AS "createdAt", m.movement_type::int AS "movementType",
      ${productColumns}, l.name AS "locationName", b.name AS "branchName",
      m.quantity::float8 AS "quantity", m.reference_type AS "referenceType",
      m.notes, u.fullname AS "createdByName"
    FROM stock_movements m
    JOIN products pr ON pr.id = m.product_id
    LEFT JOIN product_categories pc ON pc.id = pr.category_id
    LEFT JOIN inventory_locations l ON l.id = m.location_id
    LEFT JOIN branches b ON b.id = l.branch_id
    LEFT JOIN users u ON u.id = m.created_by
    WHERE m.company_id = ${scope.companyId} ${within(sql`m.created_at`, scope)}
      ${branchIs(sql`l.branch_id`, scope)}
    ORDER BY m.created_at, m.id`;
}

function adjustments(scope: CatalogScope) {
  return sql`
    SELECT ${stamp(sql`a.created_at`)} AS "createdAt", a.reason::int AS "reason",
      ${productColumns}, l.name AS "locationName", b.name AS "branchName",
      a.quantity_change::float8 AS "quantityChange", a.notes, u.fullname AS "createdByName"
    FROM stock_adjustments a
    JOIN products pr ON pr.id = a.product_id
    LEFT JOIN product_categories pc ON pc.id = pr.category_id
    LEFT JOIN inventory_locations l ON l.id = a.location_id
    LEFT JOIN branches b ON b.id = l.branch_id
    LEFT JOIN users u ON u.id = a.created_by
    WHERE a.company_id = ${scope.companyId} ${within(sql`a.created_at`, scope)}
      ${branchIs(sql`l.branch_id`, scope)}
    ORDER BY a.created_at, a.id`;
}

/** Stock transfers created in the range; the branch may be at either end. */
function transfers(scope: CatalogScope) {
  const branch = scope.branchId
    ? sql` AND (fl.branch_id = ${scope.branchId} OR tl.branch_id = ${scope.branchId})`
    : sql``;
  return sql`
    SELECT ${stamp(sql`t.created_at`)} AS "createdAt", t.status::int AS "status",
      ${productColumns}, fl.name AS "fromName", fb.name AS "fromBranch",
      tl.name AS "toName", tb.name AS "toBranch", t.quantity::float8 AS "quantity",
      t.fulfilled_quantity::float8 AS "fulfilledQuantity", cu.fullname AS "createdByName",
      ${stamp(sql`t.completed_at`)} AS "completedAt", t.notes
    FROM stock_transfers t
    JOIN products pr ON pr.id = t.product_id
    LEFT JOIN product_categories pc ON pc.id = pr.category_id
    LEFT JOIN inventory_locations fl ON fl.id = t.from_location_id
    LEFT JOIN branches fb ON fb.id = fl.branch_id
    LEFT JOIN inventory_locations tl ON tl.id = t.to_location_id
    LEFT JOIN branches tb ON tb.id = tl.branch_id
    LEFT JOIN users cu ON cu.id = t.created_by
    WHERE t.company_id = ${scope.companyId} ${within(sql`t.created_at`, scope)} ${branch}
    ORDER BY t.created_at, t.id`;
}

const inv = (
  key: string,
  summary: string,
  permission: string,
  query: CatalogReportDefinition['query'],
  dated = false,
): CatalogReportDefinition => ({ key, summary, permission, query, dated });

export const INVENTORY_CATALOG_REPORTS: CatalogReportDefinition[] = [
  inv(
    'inventory-products',
    'Product master list with on-hand totals',
    PermissionKeys.CanViewReportInventoryProducts,
    productList,
  ),
  inv(
    'inventory-stock-levels',
    'On-hand stock per product and location',
    PermissionKeys.CanViewReportInventoryStockLevels,
    (s) => stockLevels(s),
  ),
  inv(
    'inventory-by-location',
    'Stock held at each inventory location',
    PermissionKeys.CanViewReportInventoryByLocation,
    (s) => stockLevels(s),
  ),
  inv(
    'inventory-low-stock',
    'Stock levels below the product minimum',
    PermissionKeys.CanViewReportInventoryLowStock,
    (s) => stockLevels(s, true),
  ),
  inv(
    'inventory-movement',
    'Stock movements in a date range',
    PermissionKeys.CanViewReportInventoryMovement,
    movements,
    true,
  ),
  inv(
    'inventory-adjustments',
    'Stock adjustments in a date range',
    PermissionKeys.CanViewReportInventoryAdjustments,
    adjustments,
    true,
  ),
  inv(
    'inventory-transfers',
    'Stock transfers in a date range',
    PermissionKeys.CanViewReportInventoryTransfers,
    transfers,
    true,
  ),
];

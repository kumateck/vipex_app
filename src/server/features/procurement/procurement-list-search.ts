import { and, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { inventoryLocations } from '@/db/schemas/inventory';
import {
  procurementDemandConsolidationItems,
  procurementDemandConsolidations,
  procurementDemands,
  procurementGoodsReceipts,
  procurementPurchaseOrders,
  procurementSuppliers,
} from '@/db/schemas/procurement';
import { containsPattern } from '@/server/utils/like-pattern';

/**
 * Goods receipts: company scope, optional purchase order, and a search over receipt number, note,
 * purchase order number and supplier name. Related lookups are company-scoped id lists computed
 * once per query (`= any(array(select …))`), never once per row.
 */
export function goodsReceiptsWhere(p: {
  companyId: string;
  purchaseOrderId?: string | null;
  search?: string | null;
}): SQL {
  const where: SQL[] = [eq(procurementGoodsReceipts.companyId, p.companyId)];
  if (p.purchaseOrderId)
    where.push(eq(procurementGoodsReceipts.purchaseOrderId, p.purchaseOrderId));
  const q = containsPattern(p.search);
  if (q) {
    where.push(
      or(
        ilike(procurementGoodsReceipts.receiptNo, q),
        ilike(procurementGoodsReceipts.note, q),
        sql`${procurementGoodsReceipts.purchaseOrderId} = any(array(
          select ${procurementPurchaseOrders.id} from ${procurementPurchaseOrders}
          where ${procurementPurchaseOrders.companyId} = ${p.companyId}
            and (${procurementPurchaseOrders.poNo} ilike ${q}
              or ${procurementPurchaseOrders.supplierId} = any(array(
                select ${procurementSuppliers.id} from ${procurementSuppliers}
                where ${procurementSuppliers.companyId} = ${p.companyId}
                  and ${procurementSuppliers.name} ilike ${q})))))`,
      )!,
    );
  }
  return and(...where)!;
}

/**
 * Demand consolidations: company scope and a search over consolidation number, note, source or
 * target location name, and the consolidated demands' number, item code and item name.
 */
export function demandConsolidationsWhere(p: { companyId: string; search?: string | null }): SQL {
  const where: SQL[] = [eq(procurementDemandConsolidations.companyId, p.companyId)];
  const q = containsPattern(p.search);
  if (q) {
    const locationIds = sql`array(
      select ${inventoryLocations.id} from ${inventoryLocations}
      where ${inventoryLocations.companyId} = ${p.companyId}
        and ${inventoryLocations.name} ilike ${q})`;
    where.push(
      or(
        ilike(procurementDemandConsolidations.consolidationNo, q),
        ilike(procurementDemandConsolidations.note, q),
        sql`${procurementDemandConsolidations.sourceRootLocationId} = any(${locationIds})`,
        sql`${procurementDemandConsolidations.targetMainStoreLocationId} = any(${locationIds})`,
        sql`${procurementDemandConsolidations.id} = any(array(
          select ${procurementDemandConsolidationItems.consolidationId}
          from ${procurementDemandConsolidationItems}
          where ${procurementDemandConsolidationItems.demandId} = any(array(
            select ${procurementDemands.id} from ${procurementDemands}
            where ${procurementDemands.companyId} = ${p.companyId}
              and (${procurementDemands.demandNo} ilike ${q}
                or ${procurementDemands.itemCode} ilike ${q}
                or ${procurementDemands.itemName} ilike ${q})))))`,
      )!,
    );
  }
  return and(...where)!;
}

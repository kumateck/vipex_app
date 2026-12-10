import { PermissionKeys } from '@/shared/permissions/constants';
import { defineCatalogReport } from './catalog.types';
import {
  countWhere,
  groupRows,
  label,
  num,
  section,
  sum,
  text,
  whole,
  yesNo,
} from './catalog-table';
import {
  at,
  BRANCH,
  LOCATION_TYPE_LABELS,
  PRODUCT_GROUP,
  product,
  qty,
  stockList,
  type ProductRow,
  type StockRow,
} from './inventory-shared';

/** Product and stock-on-hand reports (server: `areas/inventory.ts`). */
export const INVENTORY_CATALOG = [
  defineCatalogReport<ProductRow>({
    key: 'inventory-products',
    label: 'Product Master List',
    description: 'Every product with its category, unit, minimum level and stock on hand.',
    permission: PermissionKeys.CanViewReportInventoryProducts,
    filters: [BRANCH],
    build: (rows) => ({
      summary: [
        { label: 'Products', value: whole(rows.length) },
        { label: 'Categories', value: whole(groupRows(rows, (r) => r.categoryName).length) },
        { label: 'Out of stock', value: whole(countWhere(rows, (r) => num(r.onHand) <= 0)) },
      ],
      sections: [
        section(
          'Products',
          rows,
          [
            ...product<ProductRow>(),
            ['Minimum', (r) => qty(r.minStockLevel)],
            ['On Hand', (r) => qty(r.onHand)],
            ['Locations', (r) => whole(r.locations)],
            ['Recoverable', (r) => yesNo(r.isRecoverable)],
          ],
          [PRODUCT_GROUP],
        ),
      ],
    }),
    emptyMessage: 'No products are set up.',
  }),
  defineCatalogReport<StockRow>({
    key: 'inventory-stock-levels',
    label: 'Inventory Stock Levels',
    description: 'Stock on hand per product and location.',
    permission: PermissionKeys.CanViewReportInventoryStockLevels,
    filters: [BRANCH],
    build: (rows) => ({
      summary: [
        { label: 'Products', value: whole(groupRows(rows, (r) => r.sku).length) },
        { label: 'Locations', value: whole(groupRows(rows, (r) => r.locationName).length) },
        { label: 'Units on hand', value: qty(sum(rows, (r) => r.quantity)) },
        {
          label: 'Below minimum',
          value: whole(countWhere(rows, (r) => num(r.quantity) < num(r.minStockLevel))),
        },
      ],
      sections: [stockList('Stock Levels', rows, [['Updated', (r) => at(r.updatedAt)]])],
    }),
    emptyMessage: 'No stock is held in the selected branch.',
  }),
  defineCatalogReport<StockRow>({
    key: 'inventory-by-location',
    label: 'Inventory by Location',
    description: 'Products and units held at each inventory location.',
    permission: PermissionKeys.CanViewReportInventoryByLocation,
    filters: [BRANCH],
    build: (rows) => {
      const locations = groupRows(rows, (r) => `${r.locationName} (${text(r.branchName)})`);
      return {
        summary: [
          { label: 'Locations', value: whole(locations.length) },
          { label: 'Units on hand', value: qty(sum(rows, (r) => r.quantity)) },
        ],
        sections: [
          section('Locations', locations, [
            ['Location', ([name]) => name],
            ['Type', ([, m]) => label(LOCATION_TYPE_LABELS, m[0]?.locationType)],
            ['Products', ([, m]) => whole(m.length)],
            ['Units on Hand', ([, m]) => qty(sum(m, (r) => r.quantity))],
            [
              'Below Minimum',
              ([, m]) => whole(countWhere(m, (r) => num(r.quantity) < num(r.minStockLevel))),
            ],
          ]),
          stockList(
            'Stock by Location',
            locations.flatMap(([, m]) => m),
          ),
        ],
      };
    },
    emptyMessage: 'No stock is held in the selected branch.',
  }),
  defineCatalogReport<StockRow>({
    key: 'inventory-low-stock',
    label: 'Inventory Low Stock',
    description: 'Stock levels below the product minimum, with the shortfall.',
    permission: PermissionKeys.CanViewReportInventoryLowStock,
    filters: [BRANCH],
    build: (rows) => ({
      summary: [
        { label: 'Low stock lines', value: whole(rows.length) },
        { label: 'Products', value: whole(groupRows(rows, (r) => r.sku).length) },
        { label: 'Out of stock', value: whole(countWhere(rows, (r) => num(r.quantity) <= 0)) },
      ],
      sections: [
        stockList('Low Stock', rows, [
          ['Shortfall', (r) => qty(num(r.minStockLevel) - num(r.quantity))],
        ]),
      ],
    }),
    emptyMessage: 'No stock level is below its minimum.',
  }),
];

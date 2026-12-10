import { PermissionKeys } from '@/shared/permissions/constants';
import { StockMovementType, TransferStatus } from '@/db/schemas/enums';
import { defineCatalogReport } from './catalog.types';
import { countWhere, groupRows, label, num, section, sum, text, whole } from './catalog-table';
import {
  DATES,
  MOVEMENT_LABELS,
  REASON_LABELS,
  TRANSFER_LABELS,
  activity,
  at,
  qty,
  type ActivityRow,
} from './inventory-shared';

/** Stock movement, adjustment and transfer reports for a date range. */
export const INVENTORY_ACTIVITY_CATALOG = [
  defineCatalogReport<ActivityRow>({
    key: 'inventory-movement',
    label: 'Inventory Stock Movement',
    description: 'Receipts, issues, adjustments and transfers of stock in the range.',
    permission: PermissionKeys.CanViewReportInventoryMovement,
    filters: DATES,
    build: (rows) => ({
      summary: [
        { label: 'Movements', value: whole(rows.length) },
        ...[StockMovementType.RECEIPT, StockMovementType.ISSUE].map((type) => ({
          label: `${MOVEMENT_LABELS[type]} units`,
          value: qty(
            sum(
              rows.filter((r) => r.movementType === type),
              (r) => Math.abs(num(r.quantity)),
            ),
          ),
        })),
      ],
      sections: [
        activity(
          'Movements',
          rows,
          [['Type', (r) => label(MOVEMENT_LABELS, r.movementType)]],
          [
            ['Location', (r) => text(r.locationName)],
            ['Branch', (r) => text(r.branchName)],
            ['Quantity', (r) => qty(r.quantity)],
            ['Reference', (r) => text(r.referenceType)],
          ],
        ),
      ],
    }),
    emptyMessage: 'No stock moved in the selected range.',
  }),
  defineCatalogReport<ActivityRow>({
    key: 'inventory-adjustments',
    label: 'Inventory Stock Adjustments',
    description: 'Stock adjustments in the range, by reason.',
    permission: PermissionKeys.CanViewReportInventoryAdjustments,
    filters: DATES,
    build: (rows) => ({
      summary: [
        { label: 'Adjustments', value: whole(rows.length) },
        {
          label: 'Units added',
          value: qty(
            sum(
              rows.filter((r) => num(r.quantityChange) > 0),
              (r) => r.quantityChange,
            ),
          ),
        },
        {
          label: 'Units removed',
          value: qty(
            -sum(
              rows.filter((r) => num(r.quantityChange) < 0),
              (r) => r.quantityChange,
            ),
          ),
        },
      ],
      sections: [
        section(
          'By Reason',
          groupRows(rows, (r) => label(REASON_LABELS, r.reason)),
          [
            ['Reason', ([name]) => name],
            ['Adjustments', ([, m]) => whole(m.length)],
            ['Net Change', ([, m]) => qty(sum(m, (r) => r.quantityChange))],
          ],
        ),
        activity(
          'Adjustments',
          rows,
          [['Reason', (r) => label(REASON_LABELS, r.reason)]],
          [
            ['Location', (r) => text(r.locationName)],
            ['Branch', (r) => text(r.branchName)],
            ['Change', (r) => qty(r.quantityChange)],
          ],
        ),
      ],
    }),
    emptyMessage: 'No stock was adjusted in the selected range.',
  }),
  defineCatalogReport<ActivityRow>({
    key: 'inventory-transfers',
    label: 'Inventory Stock Transfers',
    description: 'Stock transfers between locations created in the range.',
    permission: PermissionKeys.CanViewReportInventoryTransfers,
    filters: [{ kind: 'branch', label: 'Branch (either end)' }, { kind: 'dateRange' }],
    build: (rows) => ({
      summary: [
        { label: 'Transfers', value: whole(rows.length) },
        { label: 'Units requested', value: qty(sum(rows, (r) => r.quantity)) },
        { label: 'Units fulfilled', value: qty(sum(rows, (r) => r.fulfilledQuantity)) },
        {
          label: 'Open',
          value: whole(
            countWhere(
              rows,
              (r) => r.status === TransferStatus.PENDING || r.status === TransferStatus.IN_TRANSIT,
            ),
          ),
        },
      ],
      sections: [
        activity(
          'Transfers',
          rows,
          [['Status', (r) => label(TRANSFER_LABELS, r.status)]],
          [
            ['From', (r) => `${text(r.fromName)} (${text(r.fromBranch)})`],
            ['To', (r) => `${text(r.toName)} (${text(r.toBranch)})`],
            ['Quantity', (r) => qty(r.quantity)],
            ['Fulfilled', (r) => qty(r.fulfilledQuantity)],
            ['Completed', (r) => at(r.completedAt)],
          ],
        ),
      ],
    }),
    emptyMessage: 'No stock transfers were created in the selected range.',
  }),
];

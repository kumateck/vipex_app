import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { EllipsisVertical } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PermissionKeys } from '@/shared/permissions/constants';
import { UnitOfMeasure } from '@/db/schemas/enums';
import type { InventoryProduct } from '../types/inventory-product.types';

export const UNIT_OF_MEASURE_OPTIONS = [
  { value: UnitOfMeasure.PIECE, label: 'Piece' },
  { value: UnitOfMeasure.BOX, label: 'Box' },
  { value: UnitOfMeasure.CARTON, label: 'Carton' },
  { value: UnitOfMeasure.KG, label: 'Kg' },
  { value: UnitOfMeasure.LITER, label: 'Liter' },
  { value: UnitOfMeasure.METER, label: 'Meter' },
  { value: UnitOfMeasure.PACK, label: 'Pack' },
  { value: UnitOfMeasure.DOZEN, label: 'Dozen' },
] as const;

export function createInventoryProductColumns(
  categoryNameById?: ReadonlyMap<string, string>,
): VxColumnDef<InventoryProduct>[] {
  const uomNameByValue = new Map<number, string>(
    UNIT_OF_MEASURE_OPTIONS.map((item) => [item.value, item.label] as const),
  );

  return [
    {
      // Product group: sorts by name, as the old Name column did.
      accessorKey: 'name',
      header: 'Product',
      enableHiding: false,
      cell: ({ row }) => (
        <StackedCell
          lines={[
            { label: 'Name', value: row.original.name, strong: true },
            { label: 'SKU', value: row.original.sku },
            {
              label: 'Category',
              value: row.original.categoryId
                ? (categoryNameById?.get(row.original.categoryId) ?? 'Unknown category')
                : null,
            },
            {
              label: 'Unit',
              value:
                uomNameByValue.get(row.original.unitOfMeasure) ??
                String(row.original.unitOfMeasure),
            },
          ]}
        />
      ),
    },
    {
      accessorFn: (row) => (row.isRecoverable ? 'Recoverable' : 'Consumable'),
      id: 'recoverability',
      header: 'Lifecycle',
    },
    {
      accessorKey: 'minStockLevel',
      header: 'Min stock',
      cell: ({ row }) => row.original.minStockLevel || '0',
    },
    {
      id: 'actions',
      header: 'Action',
      size: 70,
      enableSorting: false,
      cell: ({ row }) => (
        <PermissionGuard permissionKey={PermissionKeys.CanUpdateProduct}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="h-8 w-8">
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link to={`/inventory/products/edit/${row.original.id}`}>Edit</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </PermissionGuard>
      ),
    },
  ];
}

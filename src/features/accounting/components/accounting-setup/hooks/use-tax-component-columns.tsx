import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { EllipsisVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { TaxComponentRow } from '../../../api';
import { StatusBadge } from '../../accounting-shared';

/** Tax components table: Component (Key, Profile) · Rate · Period · Status · Action. */
export function useTaxComponentColumns({
  canUpdate,
  taxProfileNameById,
  onEdit,
}: {
  canUpdate: boolean;
  taxProfileNameById: Map<string, string>;
  onEdit: (component: TaxComponentRow) => void;
}) {
  return useMemo<VxColumnDef<TaxComponentRow>[]>(
    () => [
      {
        id: 'profile',
        header: 'Component',
        // Profile first so sorting still orders by profile; the key stays searchable.
        accessorFn: (row) => `${taxProfileNameById.get(row.profileId) ?? row.profileId} ${row.key}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Key', value: row.original.key, strong: true },
              {
                label: 'Profile',
                value: taxProfileNameById.get(row.original.profileId) ?? row.original.profileId,
              },
            ]}
          />
        ),
      },
      {
        id: 'fraction',
        header: 'Rate',
        accessorFn: (row) => `${row.numerator}/${row.denominator}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Fraction',
                value: `${row.original.numerator}/${row.original.denominator}`,
                strong: true,
              },
              {
                label: 'Basis',
                value: (
                  <StatusBadge
                    label={row.original.inclusive ? 'Inclusive' : 'Exclusive'}
                    tone="outline"
                  />
                ),
              },
              { label: 'Order', value: row.original.sortOrder },
            ]}
          />
        ),
      },
      {
        id: 'period',
        header: 'Period',
        accessorFn: (row) =>
          `${row.startsAt.slice(0, 10)}${row.endsAt ? ` to ${row.endsAt.slice(0, 10)}` : ''}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'From', value: row.original.startsAt.slice(0, 10) },
              {
                label: 'To',
                value: row.original.endsAt ? row.original.endsAt.slice(0, 10) : 'Open',
              },
            ]}
          />
        ),
      },
      {
        id: 'active',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge label={row.original.active ? 'Active' : 'Inactive'} tone="secondary" />
        ),
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="h-8 w-8" disabled={!canUpdate}>
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(row.original)}>Edit</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [canUpdate, taxProfileNameById],
  );
}

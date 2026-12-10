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
import { TaxFilingPeriodStatus } from '@/db/schemas/enums';
import type { TaxFilingPeriodRow } from '../../../api';
import { filingPeriodStatusLabel, formatDate, StatusBadge } from '../../accounting-shared';
import type { TaxColumnProps } from './use-tax-column-props';

/** Filing periods: Period (name, from, to), Status, Notes, actions. */
export function useTaxPeriodColumns(props: TaxColumnProps) {
  return useMemo<VxColumnDef<TaxFilingPeriodRow>[]>(
    () => [
      {
        id: 'name',
        header: 'Period',
        // Name first so sorting still orders by name; the dates stay searchable.
        accessorFn: (row) => `${row.name} ${formatDate(row.dateFrom)} to ${formatDate(row.dateTo)}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Name', value: row.original.name, strong: true },
              { label: 'From', value: formatDate(row.original.dateFrom) },
              { label: 'To', value: formatDate(row.original.dateTo) },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge label={filingPeriodStatusLabel(row.original.status)} tone="secondary" />
        ),
      },
      {
        accessorKey: 'notes',
        header: 'Notes',
        cell: ({ row }) => row.original.notes || '-',
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => {
          const canReview = row.original.status === TaxFilingPeriodStatus.OPEN;
          const canSubmit = row.original.status === TaxFilingPeriodStatus.UNDER_REVIEW;
          const canClose = row.original.status === TaxFilingPeriodStatus.SUBMITTED;

          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={!canReview && !canSubmit && !canClose}
                >
                  <EllipsisVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {canReview ? (
                  <DropdownMenuItem
                    disabled={props.isMutating}
                    onClick={() => {
                      void props.runPeriodAction(
                        () =>
                          props.markTaxFilingPeriodUnderReview({ id: row.original.id }).unwrap(),
                        'Tax filing period moved to under review',
                        'Failed to move tax filing period to under review',
                      );
                    }}
                  >
                    Review
                  </DropdownMenuItem>
                ) : null}
                {canSubmit ? (
                  <DropdownMenuItem
                    disabled={props.isMutating}
                    onClick={() => {
                      void props.runPeriodAction(
                        () => props.submitTaxFilingPeriod({ id: row.original.id }).unwrap(),
                        'Tax filing period submitted',
                        'Failed to submit tax filing period',
                      );
                    }}
                  >
                    Submit
                  </DropdownMenuItem>
                ) : null}
                {canClose ? (
                  <DropdownMenuItem
                    disabled={props.isMutating}
                    onClick={() => {
                      void props.runPeriodAction(
                        () => props.closeTaxFilingPeriod({ id: row.original.id }).unwrap(),
                        'Tax filing period closed',
                        'Failed to close tax filing period',
                      );
                    }}
                  >
                    Close
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    [props],
  );
}

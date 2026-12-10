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
import { TaxFilingStatus } from '@/db/schemas/enums';
import type { TaxJournalItemRow } from '../../../api';
import {
  formatDate,
  formatDateTime,
  formatMoney,
  taxFilingStatusLabel,
  StatusBadge,
} from '../../accounting-shared';
import type { TaxColumnProps } from './use-tax-column-props';

/** Tax journal items: Posting date, Source, Amounts, Components, Filing, Status, actions. */
export function useTaxItemColumns(props: TaxColumnProps) {
  return useMemo<VxColumnDef<TaxJournalItemRow>[]>(
    () => [
      {
        id: 'postingDate',
        header: 'Posting Date',
        accessorFn: (row) => formatDate(row.postingDate),
      },
      {
        id: 'branch',
        header: 'Source',
        accessorFn: (row) =>
          `${props.branchNameById.get(row.branchId) ?? row.branchId} ${row.sourceId ?? '-'}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Branch',
                value: props.branchNameById.get(row.original.branchId) ?? row.original.branchId,
                strong: true,
              },
              { label: 'Source', value: row.original.sourceId ?? '-' },
            ]}
          />
        ),
      },
      {
        id: 'base',
        header: 'Amounts',
        accessorFn: (row) => `${formatMoney(row.taxBasePsw)} ${formatMoney(row.taxTotalPsw)}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Tax base', value: formatMoney(row.original.taxBasePsw) },
              { label: 'Tax total', value: formatMoney(row.original.taxTotalPsw), strong: true },
            ]}
          />
        ),
      },
      {
        id: 'components',
        header: 'Components',
        accessorFn: (row) =>
          `VAT ${formatMoney(row.vatPsw)} • GETFund ${formatMoney(row.getfundPsw)} • NHIL ${formatMoney(row.nhilPsw)} • COVID ${formatMoney(row.covidPsw)}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'VAT', value: formatMoney(row.original.vatPsw) },
              { label: 'GETFund', value: formatMoney(row.original.getfundPsw) },
              { label: 'NHIL', value: formatMoney(row.original.nhilPsw) },
              { label: 'COVID', value: formatMoney(row.original.covidPsw) },
            ]}
          />
        ),
      },
      {
        id: 'filingPeriod',
        header: 'Filing',
        accessorFn: (row) =>
          `${
            row.filingPeriodId
              ? (props.periodNameById.get(row.filingPeriodId) ?? row.filingPeriodId)
              : '-'
          } ${formatDateTime(row.reviewedAt)}`,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Period',
                value: row.original.filingPeriodId
                  ? (props.periodNameById.get(row.original.filingPeriodId) ??
                    row.original.filingPeriodId)
                  : '-',
                strong: true,
              },
              { label: 'Reviewed', value: formatDateTime(row.original.reviewedAt) },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const tone =
            row.original.filingStatus === TaxFilingStatus.FILED
              ? 'default'
              : row.original.filingStatus === TaxFilingStatus.READY_FOR_FILING
                ? 'secondary'
                : 'outline';
          return (
            <StatusBadge label={taxFilingStatusLabel(row.original.filingStatus)} tone={tone} />
          );
        },
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => {
          const canReady = row.original.filingStatus === TaxFilingStatus.UNFILED;
          const canFiled = row.original.filingStatus === TaxFilingStatus.READY_FOR_FILING;
          const canExclude = row.original.filingStatus !== TaxFilingStatus.FILED;

          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  disabled={!canReady && !canFiled && !canExclude}
                >
                  <EllipsisVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {canReady ? (
                  <DropdownMenuItem
                    disabled={props.isMutating || !props.selectedPeriodId || !props.userId}
                    onClick={() => {
                      void props.runTaxAction(
                        () =>
                          props
                            .markTaxItemReady({
                              id: row.original.id,
                              filingPeriodId: props.selectedPeriodId,
                              actedByUserId: props.userId,
                            })
                            .unwrap(),
                        'Tax item marked ready for filing',
                        'Failed to mark tax item ready',
                      );
                    }}
                  >
                    Ready
                  </DropdownMenuItem>
                ) : null}
                {canFiled ? (
                  <DropdownMenuItem
                    disabled={props.isMutating || !props.userId}
                    onClick={() => {
                      void props.runTaxAction(
                        () =>
                          props
                            .markTaxItemFiled({
                              id: row.original.id,
                              filingPeriodId:
                                row.original.filingPeriodId ?? props.selectedPeriodId ?? null,
                              actedByUserId: props.userId,
                            })
                            .unwrap(),
                        'Tax item marked as filed',
                        'Failed to mark tax item as filed',
                      );
                    }}
                  >
                    Filed
                  </DropdownMenuItem>
                ) : null}
                {canExclude ? (
                  <DropdownMenuItem
                    disabled={props.isMutating}
                    onClick={() => props.setExcludingRow(row.original)}
                  >
                    Exclude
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

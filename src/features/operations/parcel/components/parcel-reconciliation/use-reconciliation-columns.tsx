import { useMemo } from 'react';
import { StackedCell, type VxColumnDef, RowActionsCell } from '@/shared/datatable';
import { Button } from '@/components/ui/button';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';
import type { ParcelReconciliationCaseRow } from '../../api/parcel.api';
import { ACTION_OPTIONS, CASE_STATUS_LABEL, CASE_TYPE_OPTIONS } from './constants';
import { canUndoReconciliationCase } from './undo-reconciliation-utils';
import { formatMoneyPsw, formatReconciliationDate } from './utils';

function caseTypeLabel(caseType: number) {
  return CASE_TYPE_OPTIONS.find((option) => option.value === caseType)?.label ?? `Type ${caseType}`;
}

function actionLabel(actionType: number | null | undefined) {
  if (actionType == null) return '-';
  return (
    ACTION_OPTIONS.find((option) => option.value === actionType)?.label ?? `Action ${actionType}`
  );
}

type Input = {
  canApprove: boolean;
  canExecute: boolean;
  canUndo: boolean;
  onApproveCase: (reconciliationCase: ParcelReconciliationCaseRow) => void;
  onExecuteCase: (reconciliationCase: ParcelReconciliationCaseRow) => void;
  onUndoCase: (reconciliationCase: ParcelReconciliationCaseRow) => void;
};

/** Booking | Case (type, action) | Status | Correction | Requested (at, by) | Action. */
export function useReconciliationColumns({
  canApprove,
  canExecute,
  canUndo,
  onApproveCase,
  onExecuteCase,
  onUndoCase,
}: Input) {
  return useMemo<VxColumnDef<ParcelReconciliationCaseRow>[]>(
    () => [
      { accessorKey: 'bookingCode', header: 'Booking' },
      {
        accessorKey: 'caseType',
        header: 'Case',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Type', value: caseTypeLabel(row.original.caseType), strong: true },
              { label: 'Action', value: actionLabel(row.original.actionType) },
            ]}
          />
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) =>
          CASE_STATUS_LABEL[row.original.status] ?? `Unknown (${row.original.status})`,
      },
      {
        id: 'correction',
        header: 'Correction',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.proposedChargePsw == null ? (
            '-'
          ) : (
            <StackedCell
              lines={[
                {
                  label: 'Charge',
                  value: (
                    <>
                      {formatMoneyPsw(row.original.originalChargePsw)} →{' '}
                      <strong>{formatMoneyPsw(row.original.proposedChargePsw)}</strong>
                    </>
                  ),
                },
                { label: 'Cashier', value: row.original.sessionCashierName ?? 'Cashier' },
                {
                  label: 'Effective',
                  value: formatReconciliationDate(
                    row.original.effectiveAt ?? row.original.sessionScheduledStartTime,
                  ),
                },
              ]}
            />
          ),
      },
      {
        accessorKey: 'requestedAt',
        header: 'Requested',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'At', value: formatReconciliationDate(row.original.requestedAt) },
              { label: 'By', value: row.original.requestedByName ?? row.original.requestedBy },
            ]}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <RowActionsCell
            label="Case actions"
            primary={
              canApprove && row.original.status === 0 ? (
                <Button size="sm" onClick={() => onApproveCase(row.original)}>
                  Approve
                </Button>
              ) : canExecute && row.original.status === 1 ? (
                <Button size="sm" variant="secondary" onClick={() => onExecuteCase(row.original)}>
                  Execute
                </Button>
              ) : canUndo && canUndoReconciliationCase(row.original) ? (
                <Button size="sm" variant="outline" onClick={() => onUndoCase(row.original)}>
                  Undo
                </Button>
              ) : null
            }
          >
            <ViewParcelDetailsMenuItem parcelId={row.original.parcelId} label="View Parcel" />
          </RowActionsCell>
        ),
      },
    ],
    [canApprove, canExecute, canUndo, onApproveCase, onExecuteCase, onUndoCase],
  );
}

import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ServerDataTable, serverListProps } from '@/shared/datatable';
import { ALL, FilterBar, FilterSelect, ListPage } from '@/shared/layout';
import { useStorageClearanceList } from '../hooks';
import {
  StorageClearanceActionDialog,
  StorageClearanceResubmitDialog,
  StorageClearanceDetailDialog,
} from '../dialogs';
import { STORAGE_CLEARANCE_STATUS_OPTIONS } from '../constants';
import type { ParcelStorageClearanceRow, StorageClearanceMode } from '../types';
import { useStorageClearanceColumns } from './use-storage-clearance-columns';

const LABELS = {
  history: 'Storage Fee Clearance Requests',
  approvals: 'Storage Clearance Approvals',
  execution: 'Finance Storage Clearance Execution',
};
const DESCRIPTIONS = {
  history: 'View status, evidence and history. Review returned requests and resubmit for approval.',
  approvals: 'Review submitted requests and approve or reject them.',
  execution: 'Review current accrual, execute approved clearances, return for review, or reject.',
};
const STATUS_OPTIONS = STORAGE_CLEARANCE_STATUS_OPTIONS.map((option) => ({
  value: String(option.value),
  label: option.label,
}));
const getRowId = (row: ParcelStorageClearanceRow) => row.id;

/** Storage clearance requests, approvals or finance execution (ERP list template). */
export function StorageClearanceList({ mode }: { mode: StorageClearanceMode }) {
  const state = useStorageClearanceList(mode);
  const { table } = state;
  const columns = useStorageClearanceColumns({
    canApprove: mode === 'approvals',
    canExecute: mode === 'execution',
    requesterId: state.user?.id,
    completedIds: state.completedIds,
    onSelect: state.showDetails,
    onResubmit: state.canRequest ? state.review : undefined,
    onApprove: (row) => state.openAction(row, 'approve'),
    onReject: (row) => state.openAction(row, 'reject'),
    onExecute: (row) => state.openAction(row, 'execute'),
    onReturn: (row) => state.openAction(row, 'return'),
  });
  const filtered = Boolean(table.request.search) || state.status !== 'all';
  return (
    <ListPage
      title={LABELS[mode]}
      description={DESCRIPTIONS[mode]}
      actions={
        mode === 'history' && state.canRequest ? (
          <Button asChild>
            <Link to="/parcels/storage-clearances/new">Create Clearance</Link>
          </Button>
        ) : null
      }
    >
      <ServerDataTable
        label={LABELS[mode]}
        tableId={`parcel-storage-clearances-${mode}`}
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle="No storage clearance requests found."
        toolbar={
          <FilterBar
            filtersInDialog
            search={{
              value: table.search,
              onChange: table.setSearch,
              label: 'Search requests',
              placeholder: 'Search booking, tracking, telephone, or reason',
            }}
            active={filtered}
            onReset={() => {
              table.setSearch('');
              state.setStatus('all');
            }}
          >
            {mode === 'history' ? (
              <FilterSelect
                label="Request status"
                value={state.status === 'all' ? ALL : state.status}
                onChange={(value) => state.setStatus(value === ALL ? 'all' : value)}
                options={STATUS_OPTIONS}
                allLabel="All statuses"
              />
            ) : null}
          </FilterBar>
        }
        {...serverListProps(table, state.result, 'Could not load requests.')}
      />
      {state.action ? (
        <StorageClearanceActionDialog
          key={state.action.row.id + state.action.mode}
          row={state.action.row}
          mode={state.action.mode}
          onClose={state.closeAction}
          onCompleted={state.completeAction}
        />
      ) : null}
      {state.resubmitRow ? (
        <StorageClearanceResubmitDialog
          key={state.resubmitRow.id}
          row={state.resubmitRow}
          onClose={state.closeReview}
        />
      ) : null}
      {state.detailRow ? (
        <StorageClearanceDetailDialog row={state.detailRow} onClose={state.closeDetails} />
      ) : null}
    </ListPage>
  );
}

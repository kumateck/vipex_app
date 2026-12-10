import { ClientDataTable, useClientSearch } from '@/shared/datatable';
import { FilterBar, PageHeader } from '@/shared/layout';
import { formatSelfServiceGroupLabel } from '@/shared/self-service/group-label';
import type { SelfServiceDraft } from '../../api/self-service-agent.api';
import { useSelfServiceQueue } from '../../hooks';
import { SelfServiceDraftDialog } from '../../dialogs';
import { useSelfServiceQueueColumns } from './use-self-service-queue-columns';

const getRowId = (row: SelfServiceDraft) => row.id;
const toText = (row: SelfServiceDraft) =>
  [
    row.id,
    formatSelfServiceGroupLabel(row),
    row.senderFullname,
    row.senderPhone,
    row.senderPhone2,
    row.receiverFullname,
    row.receiverPhone,
    row.receiverPhone2,
    row.parcelContent,
  ].join(' ');

/** Kiosk queue (always-dark self-service shell): keeps its centred column, table is the shared one. */
export function SelfServiceQueue() {
  const state = useSelfServiceQueue();
  const columns = useSelfServiceQueueColumns(state);
  const search = useClientSearch(state.drafts, toText);
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      <PageHeader
        title="Self-Service Bookings"
        description="Review customer details, make corrections where needed, and complete submitted bookings."
      />
      <ClientDataTable
        label="Self-service bookings"
        tableId="self-service-queue"
        columns={columns}
        getRowId={getRowId}
        rows={search.rows}
        initialPageSize={10}
        loading={state.isLoading}
        error={state.error}
        emptyTitle={
          search.searching
            ? 'No bookings match this search'
            : 'No pending self-service bookings for your branch.'
        }
        toolbar={
          <FilterBar
            search={{
              value: search.search,
              onChange: search.setSearch,
              placeholder: 'Search booking code, sender, receiver, phone or parcel content',
            }}
            active={search.searching}
            onReset={() => search.setSearch('')}
          />
        }
      />
      {state.selectedDraft ? (
        <SelfServiceDraftDialog
          key={`${state.selectedDraft.id}:${state.selectedDraft.updatedAt}`}
          draft={state.selectedDraft}
          canEdit={
            state.canComplete &&
            (!state.selectedDraft.claimedBy || state.selectedDraft.claimedBy === state.userId)
          }
          onClose={state.onClose}
        />
      ) : null}
    </div>
  );
}

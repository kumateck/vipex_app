import { ClientDataTable, useClientSearch } from '@/shared/datatable';
import { FilterBar, PageHeader } from '@/shared/layout';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { SelfServiceDraft } from '../../api/self-service-agent.api';
import { useSelfServiceQueue } from '../../hooks';
import type { SelfServiceQueueTab } from '../../hooks/use-self-service-queue';
import { SelfServiceDraftDialog } from '../../dialogs';
import { useSelfServiceQueueColumns } from './use-self-service-queue-columns';

const getRowId = (row: SelfServiceDraft) => row.id;
const toText = (row: SelfServiceDraft) =>
  [
    row.id,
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
  const expired = state.tab === 'expired';
  const columns = useSelfServiceQueueColumns({ ...state, expired });
  const search = useClientSearch(state.drafts, toText);
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      <PageHeader
        title="Self-Service Bookings"
        description="Review customer details, make corrections where needed, and complete submitted bookings. Each parcel is its own booking."
      />
      <Tabs value={state.tab} onValueChange={(value) => state.setTab(value as SelfServiceQueueTab)}>
        <TabsList aria-label="Self-service booking lists">
          <TabsTrigger value="waiting">Waiting</TabsTrigger>
          <TabsTrigger value="expired">Expired (last 7 days)</TabsTrigger>
        </TabsList>
      </Tabs>
      <ClientDataTable
        label="Self-service bookings"
        tableId={expired ? 'self-service-queue-expired' : 'self-service-queue'}
        columns={columns}
        getRowId={getRowId}
        rows={search.rows}
        initialPageSize={10}
        loading={state.isLoading}
        error={state.error}
        emptyTitle={
          search.searching
            ? 'No bookings match this search'
            : expired
              ? 'No self-service bookings expired at your branch in the last 7 days.'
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
            !expired &&
            state.canComplete &&
            (!state.selectedDraft.claimedBy || state.selectedDraft.claimedBy === state.userId)
          }
          onClose={state.onClose}
        />
      ) : null}
    </div>
  );
}

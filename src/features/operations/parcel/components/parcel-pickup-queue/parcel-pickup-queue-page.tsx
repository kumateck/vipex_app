import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { ParcelSecondReceiverDialog } from '../../dialogs';
import { useParcelSecondReceiver } from '../../hooks';
import { PickupQueueTicketDialog } from './pickup-queue-ticket-dialog';
import { useParcelPickupQueueColumns } from './use-parcel-pickup-queue-columns';
import { usePickupQueuePage } from './use-pickup-queue-page';

const getRowId = (row: ParcelSearchRow) => row.id;

/** Pickup queue (ERP list template): search at the gate, then issue a queue number. */
export function ParcelPickupQueuePage() {
  const navigate = useNavigate();
  const { isPickupQueueEnabled, search, list, ticket } = usePickupQueuePage();
  const { selectedParcel, setSelectedParcel, parcelDetails, refetchParcelDetails } = ticket;
  const handleViewQueue = useCallback(
    (parcel: ParcelSearchRow) => setSelectedParcel(parcel),
    [setSelectedParcel],
  );
  const columns = useParcelPickupQueueColumns({ onViewQueue: handleViewQueue });
  const secondReceiver = useParcelSecondReceiver(() => void refetchParcelDetails());

  return (
    <ListPage
      title="Pickup Queue"
      description="Find parcels received at this branch and issue a queue number for office pickup."
      aboveTable={
        !isPickupQueueEnabled ? (
          <div className="text-muted-foreground rounded-md border border-dashed p-4 text-sm">
            This branch has not enabled pickup queue yet. Turn on “Use pickup queue” in branch
            settings to use this page.
            <div className="mt-3">
              <Button variant="outline" size="sm" onClick={() => navigate('/branches')}>
                Open Branch Settings
              </Button>
            </div>
          </div>
        ) : null
      }
    >
      <ClientDataTable
        label="Parcels for the pickup queue"
        tableId="parcel-pickup-queue"
        columns={columns}
        getRowId={getRowId}
        rows={list.hasSearched ? list.rows : undefined}
        initialPageSize={10}
        loading={list.isSearching}
        emptyTitle={
          list.hasSearched
            ? 'No parcel ready for office pickup matches this search'
            : 'Search for a parcel first. This page does not preload waiting parcels.'
        }
        toolbar={
          <FilterBar
            search={{
              value: search.value,
              onChange: search.setValue,
              placeholder: 'Search by tracking, booking, telephone, or customer name',
              onSubmit: () => void search.submit(),
            }}
          />
        }
      />

      <PickupQueueTicketDialog
        open={Boolean(selectedParcel)}
        parcel={selectedParcel}
        parcelDetails={parcelDetails}
        isPickupQueueEnabled={selectedParcel?.pickupQueueEnabled ?? isPickupQueueEnabled}
        isCreatingQueue={ticket.isCreatingQueue}
        sendSms={ticket.sendSms}
        onSendSmsChange={ticket.setSendSms}
        onClose={() => setSelectedParcel(null)}
        onGenerateQueueTicket={() => void ticket.handleGenerateQueueTicket()}
        onSecondReceiver={
          secondReceiver.canManage && selectedParcel
            ? () =>
                secondReceiver.open({
                  id: selectedParcel.id,
                  bookingCode: selectedParcel.bookingCode,
                  status: selectedParcel.status,
                  receiverName: selectedParcel.receiverName ?? null,
                  receiverPhone: selectedParcel.receiverPhone ?? null,
                  secondReceiverName: parcelDetails?.summary?.secondReceiverName,
                  secondReceiverPhone: parcelDetails?.summary?.secondReceiverPhone,
                })
            : undefined
        }
      />
      {secondReceiver.parcel ? <ParcelSecondReceiverDialog state={secondReceiver} /> : null}
    </ListPage>
  );
}

import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ListPage } from '@/shared/layout';
import { ParcelInternalTransfersCreateFormCard } from './parcel-internal-transfers-create-form-card';
import { ParcelInternalTransfersSearchCard } from './parcel-internal-transfers-search-card';
import { ParcelInternalTransfersSelectedParcelsCard } from './parcel-internal-transfers-selected-parcels-card';
import { useInternalTransferCreate } from './use-internal-transfer-create';
import { useParcelInternalTransfersSearchColumns } from './use-parcel-internal-transfers-search-columns';

/** Create a parcel internal transfer: form, parcel search table and the selected parcels. */
export function ParcelInternalTransfersPage() {
  const navigate = useNavigate();
  const state = useInternalTransferCreate();
  const { holders } = state;
  const searchColumns = useParcelInternalTransfersSearchColumns({
    selectedParcelIds: state.selectedParcelIds,
    onAddParcel: state.handleAddParcel,
  });

  if (!state.canRead) {
    return (
      <ListPage
        title="Internal Transfers Restricted"
        description="Your role does not include permission to view parcel internal transfers."
      >
        {null}
      </ListPage>
    );
  }

  return (
    <ListPage
      title="Create Parcel Internal Transfer"
      description="Move parcels between branch holders without changing shipment status."
      actions={
        <Button variant="outline" onClick={() => navigate('/parcels/internal-transfers/history')}>
          View History
        </Button>
      }
    >
      <div className="grid gap-4 xl:grid-cols-[430px_minmax(0,1fr)]">
        <ParcelInternalTransfersCreateFormCard
          canCreate={state.canCreate}
          sourceHolderType={holders.sourceHolderType}
          onSourceHolderTypeChange={holders.setSourceHolderType}
          sourceLocationId={holders.sourceLocationId}
          onSourceLocationIdChange={holders.setSourceLocationId}
          sourceWarehouseId={holders.sourceWarehouseId}
          onSourceWarehouseIdChange={holders.setSourceWarehouseId}
          destinationHolderType={holders.destinationHolderType}
          onDestinationHolderTypeChange={holders.setDestinationHolderType}
          destinationLocationId={holders.destinationLocationId}
          onDestinationLocationIdChange={holders.setDestinationLocationId}
          destinationWarehouseId={holders.destinationWarehouseId}
          onDestinationWarehouseIdChange={holders.setDestinationWarehouseId}
          notes={state.notes}
          onNotesChange={state.setNotes}
          locationOptions={state.locationOptions}
          warehouseOptions={state.warehouseOptions}
          isCreating={state.isCreating}
          selectedParcelsCount={state.selectedParcels.length}
          onCreateTransfer={() => void state.handleCreateTransfer()}
        />

        <div className="min-w-0 space-y-4">
          <ParcelInternalTransfersSearchCard search={state.search} columns={searchColumns} />
          <ParcelInternalTransfersSelectedParcelsCard
            selectedParcels={state.selectedParcels}
            onRemoveParcel={state.handleRemoveParcel}
          />
        </div>
      </div>
    </ListPage>
  );
}

import { ServerDataTable } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  PendingDeliveryChangeRequestsCard,
  ReviewDeliveryChangeRequestDialog,
} from '@/features/operations/delivery-change-requests';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { useQueryTablePaging } from '../parcel-query-table';
import { AddressCollectionHistory } from './address-collection-history';
import { ParcelHomeDeliveryAddressDialog } from './dialogs';
import { useHomeDeliveryAddress } from './hooks';
import { useHomeDeliveryAddressColumns } from './use-home-delivery-address-columns';

const getRowId = (row: ParcelSearchRow) => row.id;

/** Home delivery address collection (ERP list template). */
export function ParcelHomeDeliveryAddress() {
  const state = useHomeDeliveryAddress();
  const { query, listQuery, changeReview } = state;
  const columns = useHomeDeliveryAddressColumns(state);
  const rows = listQuery.data?.data ?? [];
  const pendingChanges = changeReview.requests.length;
  const paging = useQueryTablePaging({
    query,
    meta: listQuery.data?.meta,
    rowCount: rows.length,
    onRequestChange: state.onRequestChange,
  });
  return (
    <ListPage
      title="Home Delivery Address Collection"
      description="Call receiver, collect home address and delivery fee, then move to address collected."
    >
      <Tabs defaultValue="pending" className="gap-4">
        <TabsList aria-label="Address collection">
          <TabsTrigger value="pending">Awaiting collection</TabsTrigger>
          <TabsTrigger value="collected">Collected</TabsTrigger>
          <TabsTrigger value="rider-changes">
            Rider changes
            {pendingChanges > 0 ? (
              <Badge variant="secondary" className="ml-1.5 tabular-nums">
                {pendingChanges}
              </Badge>
            ) : null}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="pending">
          <ServerDataTable
            label="Parcels waiting for a delivery address"
            tableId="parcel-home-delivery-address"
            columns={columns}
            getRowId={getRowId}
            columnToggle
            rows={rows}
            {...paging}
            loading={listQuery.isLoading}
            refreshing={listQuery.isFetching && !listQuery.isLoading}
            error={listQuery.error ? 'Home delivery parcels could not be loaded.' : null}
            onRetry={() => void listQuery.refetch()}
            emptyTitle={query.search ? 'No parcels match this search' : 'No home delivery requests'}
            toolbar={
              <FilterBar
                search={{
                  value: state.searchInput,
                  onChange: state.setSearchInput,
                  placeholder: 'Search by tracking, booking, receiver',
                  onSubmit: state.onSearch,
                }}
              />
            }
          />
        </TabsContent>
        <TabsContent value="collected">
          <AddressCollectionHistory key={`${state.companyId}:${state.branchId}`} />
        </TabsContent>
        <TabsContent value="rider-changes">
          <PendingDeliveryChangeRequestsCard
            requests={changeReview.requests}
            isLoading={changeReview.isLoading}
            onReview={changeReview.open}
          />
        </TabsContent>
      </Tabs>

      <ParcelHomeDeliveryAddressDialog
        parcel={state.selectedParcel}
        dropoffAddress={state.dropoffAddress}
        onDropoffAddressChange={state.setDropoffAddress}
        deliveryFee={state.deliveryFee}
        onDeliveryFeeChange={state.setDeliveryFee}
        isSaving={state.isSaving}
        onClose={state.onClose}
        onSubmit={state.onSubmit}
      />
      <ReviewDeliveryChangeRequestDialog
        request={changeReview.selected}
        isSubmitting={changeReview.isSubmitting}
        onClose={changeReview.close}
        onSubmit={changeReview.submit}
      />
    </ListPage>
  );
}

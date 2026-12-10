import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ListPage } from '@/shared/layout';
import { DeliveryCashierSecondReceivers } from '../../delivery-cashier-second-receivers';
import { ParcelSessionGuard } from '../parcel-session-guard';
import { DeliveryCashierTable } from './delivery-cashier-table';
import { FinalizeDeliveryDialog } from './dialogs';
import { useDeliveryCashier } from './hooks';

export function ParcelDeliveryCashier() {
  const {
    canManageSecondReceivers,
    searchInput,
    setSearchInput,
    onSearch,
    onRequestChange,
    query,
    listQuery,
    selectedParcel,
    setSelectedParcel,
    deliveryAddress,
    assignedRiderLabel,
    deliveryAtLabel,
    configuredDeliveryFeePsw,
    outstanding,
    hasToBePaidOutstanding,
    outstandingTotalPsw,
    principalAmount,
    setPrincipalAmount,
    deliveryFeeAmount,
    setDeliveryFeeAmount,
    paymentMethod,
    setPaymentMethod,
    isFinalizing,
    isRefreshing,
    isFinalizeConfirmOpen,
    setIsFinalizeConfirmOpen,
    closeFinalizeDialog,
    onFinalize,
    onReturnToPickup,
    isReturningToPickup,
  } = useDeliveryCashier();
  const [tab, setTab] = useState('finalization');
  return (
    <ListPage
      title="Delivery Cashier"
      description={
        tab === 'upcoming-handovers'
          ? 'Add a second receiver before the rider completes delivery. The rider can select this person on mobile after refreshing.'
          : 'Receive rider money for successful handovers and finalize to delivered at home. Return mistaken handovers to the main office for pickup.'
      }
    >
      <ParcelSessionGuard>
        <Tabs value={tab} onValueChange={setTab} className="gap-4">
          <TabsList aria-label="Delivery cashier workflows" className="w-full sm:w-fit">
            <TabsTrigger value="finalization">Finalization</TabsTrigger>
            {canManageSecondReceivers ? (
              <TabsTrigger value="upcoming-handovers">Upcoming Handovers</TabsTrigger>
            ) : null}
          </TabsList>
          <TabsContent value="finalization">
            <DeliveryCashierTable
              searchInput={searchInput}
              onSearchInputChange={setSearchInput}
              onSearchSubmit={onSearch}
              query={query}
              data={listQuery.data?.data ?? []}
              meta={listQuery.data?.meta}
              loading={listQuery.isLoading}
              refreshing={listQuery.isFetching && !listQuery.isLoading}
              error={Boolean(listQuery.error)}
              onRetry={() => void listQuery.refetch()}
              onRequestChange={onRequestChange}
              onFinalize={setSelectedParcel}
              onReturnToPickup={onReturnToPickup}
              isReturningToPickup={isReturningToPickup}
            />
          </TabsContent>
          {canManageSecondReceivers ? (
            <TabsContent value="upcoming-handovers">
              <DeliveryCashierSecondReceivers />
            </TabsContent>
          ) : null}
        </Tabs>

        <FinalizeDeliveryDialog
          parcel={selectedParcel}
          deliveryAddress={deliveryAddress}
          assignedRiderLabel={assignedRiderLabel}
          deliveryAtLabel={deliveryAtLabel}
          configuredDeliveryFeePsw={configuredDeliveryFeePsw}
          outstanding={outstanding}
          hasToBePaidOutstanding={hasToBePaidOutstanding}
          outstandingTotalPsw={outstandingTotalPsw}
          principalAmount={principalAmount}
          onPrincipalAmountChange={setPrincipalAmount}
          deliveryFeeAmount={deliveryFeeAmount}
          onDeliveryFeeAmountChange={setDeliveryFeeAmount}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={setPaymentMethod}
          isFinalizing={isFinalizing}
          isRefreshing={isRefreshing}
          isFinalizeConfirmOpen={isFinalizeConfirmOpen}
          onFinalizeConfirmOpenChange={setIsFinalizeConfirmOpen}
          onClose={closeFinalizeDialog}
          onFinalize={onFinalize}
        />
      </ParcelSessionGuard>
    </ListPage>
  );
}

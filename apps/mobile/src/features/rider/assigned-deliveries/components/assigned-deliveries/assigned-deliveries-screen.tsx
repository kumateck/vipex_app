import { StyleSheet, View } from 'react-native';
import { AppText, EmptyState, Screen } from '@mobile/components/ui/v2';
import Animated from 'react-native-reanimated';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import { useAssignedDeliveries, useAssignedDeliveriesMotion } from '../../hooks';
import { AssignedDeliveriesHeader } from './assigned-deliveries-header';
import { AssignedDeliveriesSummary } from './assigned-deliveries-summary';
import { AssignedDeliveriesSearch } from './assigned-deliveries-search';
import { AssignedDeliveryCard } from './assigned-delivery-card';
import { AssignedDeliveryDetails } from './assigned-delivery-details';
import { AssignedDeliveriesQueueState } from './assigned-deliveries-state';
import { DeliveryChangeRequestDialog, DeliverySignatureDialog } from '../../dialogs';

export function AssignedDeliveriesScreen() {
  const deliveries = useAssignedDeliveries();
  const motion = useAssignedDeliveriesMotion();

  if (!deliveries.canView) {
    return (
      <Screen scrollable={false}>
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="You do not have permission to access rider operations."
        />
      </Screen>
    );
  }

  const hasSearch = Boolean(deliveries.search.trim());
  const signatureDelivery =
    deliveries.currentRows.find((row) => row.parcelId === deliveries.signatureParcelId) ?? null;

  return (
    <>
      <Screen
        contentStyle={styles.screen}
        refreshing={deliveries.refreshing && !deliveries.loading}
        onRefresh={deliveries.refresh}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View style={motion.headerStyle}>
          <AssignedDeliveriesHeader />
        </Animated.View>
        <Animated.View style={motion.summaryStyle}>
          <AssignedDeliveriesSummary
            count={deliveries.hasData ? deliveries.currentRows.length : undefined}
            expectedPsw={deliveries.hasData ? deliveries.totalExpectedPsw : undefined}
          />
        </Animated.View>
        <Animated.View style={[styles.content, motion.listStyle]}>
          <AssignedDeliveriesSearch
            value={deliveries.search}
            onChange={deliveries.setSearch}
            onClear={deliveries.clearSearch}
          />
          <View style={styles.sectionHeader}>
            <AppText variant="headline" style={styles.sectionTitle}>
              Delivery queue
            </AppText>
            {deliveries.hasData ? (
              <AppText variant="caption1" tone="subtle" style={styles.sectionCount}>
                {deliveries.assignedRows.length}{' '}
                {deliveries.assignedRows.length === 1 ? 'stop' : 'stops'}
              </AppText>
            ) : null}
          </View>

          <AssignedDeliveriesQueueState
            loading={deliveries.loading}
            error={deliveries.error}
            hasData={deliveries.hasData}
            hasMatches={deliveries.assignedRows.length > 0}
            filtered={hasSearch}
            onReset={deliveries.clearSearch}
            onRefresh={deliveries.refresh}
          >
            <View style={styles.list}>
              {deliveries.assignedRows.map((delivery) => {
                const expanded = deliveries.selectedParcelId === delivery.parcelId;
                return (
                  <View key={delivery.parcelId} style={styles.deliveryItem}>
                    <AssignedDeliveryCard
                      delivery={delivery}
                      expanded={expanded}
                      onToggle={deliveries.toggleParcel}
                    />
                    {expanded ? (
                      <AssignedDeliveryDetails
                        delivery={delivery}
                        canComplete={deliveries.canCompleteDelivery}
                        hasPendingChange={Boolean(delivery.hasPendingDeliveryChange)}
                        activeAction={deliveries.activeAction}
                        onConfirm={deliveries.openSignature}
                        onRequestChange={deliveries.openChangeRequest}
                        onReturn={(parcelId) => void deliveries.runAction(parcelId, 'returned')}
                      />
                    ) : null}
                  </View>
                );
              })}
            </View>
          </AssignedDeliveriesQueueState>
        </Animated.View>
      </Screen>
      {signatureDelivery ? (
        <DeliverySignatureDialog
          key={signatureDelivery.parcelId}
          delivery={signatureDelivery}
          busy={deliveries.activeAction?.type === 'delivered'}
          onClose={deliveries.closeSignature}
          onConfirm={(input) => void deliveries.confirmHandover(input)}
          onSecondReceiverSaved={deliveries.updateSecondReceiver}
        />
      ) : null}
      {deliveries.changeRequestTarget ? (
        <DeliveryChangeRequestDialog
          key={deliveries.changeRequestTarget.parcelId}
          target={deliveries.changeRequestTarget}
          busy={deliveries.isSubmittingChange}
          onClose={deliveries.closeChangeRequest}
          onSubmit={(input) => void deliveries.submitChangeRequest(input)}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { paddingBottom: mobileSpacing.xxxl },
  content: { gap: mobileSpacing.md },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { ...mobileTextStyles.headline },
  sectionCount: { ...mobileTextStyles.caption1, fontWeight: '600' },
  list: { gap: mobileSpacing.md },
  deliveryItem: { gap: mobileSpacing.sm },
});

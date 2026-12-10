import { useState } from 'react';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Screen,
  SkeletonCard,
  TextField,
} from '@mobile/components/ui/v2';
import { Pressable, StyleSheet } from 'react-native';
import { useAuth } from '@mobile/providers/auth-provider';
import { canReviewDeliveryChanges } from '@mobile/lib/permissions';
import { mobileTextStyles } from '@mobile/theme/layout';
import { useDeliveryChangeReview } from '../../hooks';

const money = (psw: number | null) => `GHS ${((psw ?? 0) / 100).toFixed(2)}`;

export function DeliveryChangeReviewScreen() {
  const { session } = useAuth();
  const canReview = canReviewDeliveryChanges(session.user?.permissions ?? []);
  const workflow = useDeliveryChangeReview(canReview);
  const [note, setNote] = useState('');

  if (!canReview)
    return (
      <Screen scrollable={false}>
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="You do not have permission to review delivery address and fee changes."
        />
      </Screen>
    );

  const close = () => {
    workflow.setSelected(null);
    setNote('');
  };

  return (
    <Screen>
      <PageHeader
        title="Delivery Change Reviews"
        subtitle="Approve or reject rider-requested address and delivery-fee changes for your branch."
        actions={<Button title="Refresh" variant="ghost" onPress={() => void workflow.load()} />}
      />
      {workflow.selected ? (
        <>
          <Card>
            <AppText variant="headline" style={styles.title}>
              {workflow.selected.bookingCode}
            </AppText>
            <AppText variant="subhead" tone="muted" style={styles.text}>
              Rider: {workflow.selected.riderName ?? '-'}
            </AppText>
            <AppText variant="footnote" weight="600" tone="muted">
              Current
            </AppText>
            <AppText variant="subhead" style={styles.text}>
              {workflow.selected.currentDropoffAddress ?? 'No address'} ·{' '}
              {money(workflow.selected.currentChargePsw)}
            </AppText>
            <AppText variant="footnote" weight="600" tone="muted">
              Requested
            </AppText>
            <AppText variant="subhead" style={styles.text}>
              {workflow.selected.requestedDropoffAddress ?? 'No address'} ·{' '}
              {money(workflow.selected.requestedChargePsw)}
            </AppText>
            <AppText variant="footnote" weight="600" tone="muted">
              Rider reason
            </AppText>
            <AppText variant="subhead" tone="muted" style={styles.text}>
              {workflow.selected.reason ?? '-'}
            </AppText>
            <TextField
              label="Review note (optional)"
              value={note}
              onChangeText={setNote}
              multiline
              maxLength={500}
            />
            <Button
              title="Approve change"
              loading={workflow.saving}
              onPress={() => void workflow.decide('APPROVED', note)}
            />
            <Button
              title="Reject change"
              variant="secondary"
              disabled={workflow.saving}
              onPress={() => void workflow.decide('REJECTED', note)}
            />
          </Card>
          <Button title="Back to requests" variant="ghost" onPress={close} />
        </>
      ) : workflow.loading ? (
        <SkeletonCard />
      ) : workflow.requests.length ? (
        workflow.requests.map((request) => (
          <Pressable key={request.deliveryId} onPress={() => workflow.setSelected(request)}>
            <Card>
              <AppText variant="headline" style={styles.title}>
                {request.bookingCode}
              </AppText>
              <AppText variant="subhead" tone="muted" style={styles.text}>
                Rider: {request.riderName ?? '-'}
              </AppText>
              <AppText variant="subhead" tone="subtle" style={styles.text}>
                {request.currentDropoffAddress ?? 'No current address'} →{' '}
                {request.requestedDropoffAddress ?? 'No requested address'}
              </AppText>
              <AppText variant="subhead" tone="subtle" style={styles.text}>
                {money(request.currentChargePsw)} → {money(request.requestedChargePsw)}
              </AppText>
            </Card>
          </Pressable>
        ))
      ) : (
        <AppText variant="subhead" tone="subtle" style={styles.text}>
          No delivery changes are awaiting review.
        </AppText>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...mobileTextStyles.headline },
  text: { ...mobileTextStyles.subhead },
});

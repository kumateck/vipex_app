import { ParcelInstructions } from '@mobile/components/courier';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Screen,
  TextField,
} from '@mobile/components/ui/v2';
import { PickupOfficeText } from '@mobile/features/operations/parcel-receiving-office';
import { ParcelHandoverNoteAction } from '@mobile/features/operations/parcel-handover-note';
import { useState } from 'react';
import { Text } from 'react-native';
import { canCaptureReceiverSignature, canViewReceiverSignatures } from '@mobile/lib/permissions';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { useAuth } from '@mobile/providers/auth-provider';
import { ReceiverSignatureDialog } from '../../dialogs';
import { useReceiverSignatures } from '../../hooks';
import { BatchSignatureQueue } from './batch-signature-queue';

export function ReceiverSignaturesScreen() {
  const { session } = useAuth();
  const { theme } = useAppearance();
  const branchId = session.user?.branch?.id;
  const allowed = canViewReceiverSignatures(session.user?.permissions);
  const cashierAllowed = canCaptureReceiverSignature(session.user?.permissions);
  const signatures = useReceiverSignatures(branchId, cashierAllowed);
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const submitSearch = () => {
    signatures.search(search);
    setSubmittedSearch(search.trim());
  };
  const { page, selected } = signatures;

  if (!allowed || !branchId) {
    return (
      <Screen scrollable={false}>
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="Receiver Cashier or Waiting for Pickup permission and an assigned branch are required."
        />
      </Screen>
    );
  }

  return (
    <Screen keyboardShouldPersistTaps="handled">
      <PageHeader
        title="Receiver Signatures"
        subtitle="Capture one signature for the parcel or list requested by the handover operator."
      />
      <Card>
        <TextField
          value={search}
          onChangeText={setSearch}
          placeholder="Booking, tracking, name, or phone"
          accessibilityLabel="Search receiver signatures"
          maxLength={100}
          returnKeyType="search"
          onSubmitEditing={submitSearch}
        />
        <Button title="Search" variant="secondary" onPress={submitSearch} />
      </Card>
      <BatchSignatureQueue
        key={branchId}
        branchId={branchId}
        search={submittedSearch}
        allowed={allowed}
      />
      {cashierAllowed ? (
        <Text accessibilityRole="header" style={{ color: theme.colors.text, fontWeight: '600' }}>
          Single-parcel signatures
        </Text>
      ) : null}
      {signatures.saved ? (
        <Text accessibilityLiveRegion="polite" style={{ color: theme.colors.success }}>
          {signatures.saved}
        </Text>
      ) : null}
      {signatures.loadError ? (
        <Card>
          <AppText variant="subhead" tone="danger">
            {signatures.loadError}
          </AppText>
          <Button title="Retry" variant="secondary" onPress={signatures.refresh} />
        </Card>
      ) : cashierAllowed && !page ? (
        <AppText variant="subhead" tone="muted">
          Loading signatures…
        </AppText>
      ) : null}
      {page?.rows.length === 0 ? (
        <AppText variant="subhead" tone="muted">
          {submittedSearch
            ? 'No signature request matches this search. Ask the cashier to verify OTP and choose Request Signature in Receiver Cashier. A parcel whose delivery was reversed needs a new request.'
            : 'No signature requests at this branch.'}
        </AppText>
      ) : null}
      {page?.rows.map((row) => (
        <Card key={row.handoverId}>
          <AppText variant="subhead" weight="600">
            {row.bookingCode}
          </AppText>
          <AppText variant="subhead">
            {row.receiverName || 'Receiver'}
            {row.receiverTelephone ? ` · ${row.receiverTelephone}` : ''}
          </AppText>
          <AppText variant="subhead" tone="muted">
            {row.parcelDetails}
          </AppText>
          <ParcelInstructions callSender={row.callSender} />
          <ParcelHandoverNoteAction
            parcelId={row.id}
            hasHandoverNote={row.hasHandoverNote}
            handoverNoteCritical={row.handoverNoteCritical}
          />
          <AppText variant="subhead" tone="muted">
            Collector: {row.collectorName} · Associate: {row.associateName}
          </AppText>
          <PickupOfficeText
            location={row.pickupLocationName}
            office={row.receivingOfficeName}
            style={{ color: theme.colors.textMuted }}
          />
          {row.signedAt ? (
            <AppText variant="subhead" tone="success">
              Signed · Awaiting desktop confirmation
            </AppText>
          ) : (
            <Button title="Capture signature" onPress={() => signatures.select(row)} />
          )}
        </Card>
      ))}
      {signatures.hasPrevious ? (
        <Button title="First page" variant="secondary" onPress={signatures.firstPage} />
      ) : null}
      {page?.next ? (
        <Button
          title="Next page"
          variant="secondary"
          onPress={() => page.next && signatures.nextPage(page.next)}
        />
      ) : null}
      {selected ? (
        <ReceiverSignatureDialog
          key={selected.handoverId}
          collector={selected.collectorName}
          trackingCode={selected.trackingCode}
          pickup={selected}
          callSender={selected.callSender}
          busy={signatures.saving}
          error={signatures.saveError}
          onClose={signatures.close}
          onSave={(image) => void signatures.submit(image)}
        />
      ) : null}
    </Screen>
  );
}

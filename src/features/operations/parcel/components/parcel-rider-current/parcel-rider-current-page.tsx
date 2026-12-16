import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { ListPage, SummaryStrip } from '@/shared/layout';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  useAddCustomerCardMutation,
  useListCardOptionsQuery,
  useListCustomerCardsQuery,
} from '@/features/customers/api';
import { useUploadImageMutation } from '@/features/uploads/api/uploads.api';
import { useAuthStore } from '@/stores/auth-store';
import {
  DeliveryChangeRequestDialog,
  useRiderDeliveryChangeRequest,
} from '@/features/operations/delivery-change-requests';
import {
  type RiderDoorstepRecord,
  useListRiderDoorstepParcelsQuery,
  useRiderGivenParcelToCustomerMutation,
  useRiderReturnParcelToOfficeMutation,
} from '../../api/parcel.api';
import { useRiderDeliveryOtp } from '../../hooks/use-rider-delivery-otp';
import { DeliveryHandoverDialog } from './delivery-handover-dialog';
import { RiderCurrentTable } from './rider-current-table';
import type { CardMode, HandoverTarget } from './types';

const NO_ROWS: RiderDoorstepRecord[] = [];
const formatGhs = (psw: number | undefined) => `GHS ${((psw ?? 0) / 100).toFixed(2)}`;

export function ParcelRiderCurrentPage() {
  const user = useAuthStore((state) => state.user);
  const riderUserId = user?.id ?? '';

  const [selected, setSelected] = useState<RiderDoorstepRecord | null>(null);
  const [signature, setSignature] = useState<{ image: string | undefined; token: string }>();
  const [handoverTarget, setHandoverTarget] = useState<HandoverTarget>('main');

  const [mainCardMode, setMainCardMode] = useState<CardMode>('none');
  const [mainExistingCardRecordId, setMainExistingCardRecordId] = useState('');
  const [mainNewCardTypeId, setMainNewCardTypeId] = useState('');
  const [mainNewCardNumber, setMainNewCardNumber] = useState('');

  const [secondCardMode, setSecondCardMode] = useState<CardMode>('none');
  const [secondExistingCardRecordId, setSecondExistingCardRecordId] = useState('');
  const [secondNewCardTypeId, setSecondNewCardTypeId] = useState('');
  const [secondNewCardNumber, setSecondNewCardNumber] = useState('');
  const otpRequired = selected?.requirePickupOtp ?? true;
  const otp = useRiderDeliveryOtp(otpRequired ? selected?.parcelId : undefined, handoverTarget);
  const signatureImage = signature?.token === otp.token ? signature.image : undefined;

  const { data, error, refetch, isLoading, isFetching } = useListRiderDoorstepParcelsQuery(
    { riderUserId, mode: 'current' },
    { skip: !riderUserId },
  );
  const { data: cardOptions = [] } = useListCardOptionsQuery();
  const { data: mainReceiverCards = [] } = useListCustomerCardsQuery(
    { customerId: selected?.receiverId ?? '' },
    { skip: !selected?.receiverId },
  );
  const { data: secondReceiverCards = [] } = useListCustomerCardsQuery(
    { customerId: selected?.secondReceiverId ?? '' },
    { skip: !selected?.secondReceiverId },
  );

  const [addCustomerCard] = useAddCustomerCardMutation();
  const [uploadImage, { isLoading: isUploadingSignature }] = useUploadImageMutation();
  const [riderGiven, { isLoading: isConfirming }] = useRiderGivenParcelToCustomerMutation();
  const [riderReturned, { isLoading: isReturning }] = useRiderReturnParcelToOfficeMutation();
  const changeRequest = useRiderDeliveryChangeRequest();

  const openDeliveryDetails = (row: RiderDoorstepRecord) => {
    setSelected(row);
    setSignature(undefined);
    setHandoverTarget(row.secondReceiverId ? 'second' : 'main');
    setMainCardMode('none');
    setMainExistingCardRecordId('');
    setMainNewCardTypeId('');
    setMainNewCardNumber('');
    setSecondCardMode('none');
    setSecondExistingCardRecordId('');
    setSecondNewCardTypeId('');
    setSecondNewCardNumber('');
    otp.reset();
  };

  const handleReturn = async (row: RiderDoorstepRecord) => {
    try {
      await riderReturned({ parcelId: row.parcelId, riderUserId }).unwrap();
      toast.success('Parcel marked Returned by Rider for branch reprocessing');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to return parcel');
    }
  };

  async function resolveCardForCustomer(input: {
    customerId: string;
    mode: CardMode;
    existingRecordId: string;
    existingCards: Array<{ id: string; cardId: string; cardNumber: string }>;
    newCardTypeId: string;
    newCardNumber: string;
  }): Promise<{ cardId: string; cardNumber: string } | null> {
    if (input.mode === 'none') return null;

    if (input.mode === 'existing') {
      const found = input.existingCards.find((card) => card.id === input.existingRecordId);
      if (!found) throw new Error('Select an existing card');
      return { cardId: found.cardId, cardNumber: found.cardNumber };
    }

    const cardId = input.newCardTypeId.trim();
    const cardNumber = input.newCardNumber.trim();
    if (!cardId || !cardNumber) throw new Error('Select card type and enter card number');

    await addCustomerCard({ customerId: input.customerId, cardId, cardNumber }).unwrap();
    return { cardId, cardNumber };
  }

  const onConfirm = async () => {
    if (!selected || (otpRequired && !otp.token)) return;
    if (!signatureImage) {
      toast.error('Receiver signature is required');
      return;
    }

    try {
      let signatureUrl = signatureImage;
      if (signatureImage.startsWith('data:')) {
        const upload = await uploadImage({
          modelType: 'delivery-handover-signature',
          modelId: selected.parcelId,
          dataUrl: signatureImage,
          fileName: `${selected.parcelId}-handover-signature.png`,
        }).unwrap();
        signatureUrl = upload.url;
      }

      const mainCard = await resolveCardForCustomer({
        customerId: selected.receiverId,
        mode: mainCardMode,
        existingRecordId: mainExistingCardRecordId,
        existingCards: mainReceiverCards,
        newCardTypeId: mainNewCardTypeId,
        newCardNumber: mainNewCardNumber,
      });

      const secondReceiverId = handoverTarget === 'second' ? selected.secondReceiverId : null;
      let secondCard: { cardId: string; cardNumber: string } | null = null;

      if (secondReceiverId) {
        secondCard = await resolveCardForCustomer({
          customerId: secondReceiverId,
          mode: secondCardMode,
          existingRecordId: secondExistingCardRecordId,
          existingCards: secondReceiverCards,
          newCardTypeId: secondNewCardTypeId,
          newCardNumber: secondNewCardNumber,
        });
      }

      await riderGiven({
        parcelId: selected.parcelId,
        riderUserId,
        signatureImage: signatureUrl,
        receiverOtpVerificationToken: otpRequired ? (otp.token ?? undefined) : undefined,
        handoverTarget,
        secondReceiverId: secondReceiverId ?? null,
        cardId: mainCard?.cardId ?? null,
        cardNumber: mainCard?.cardNumber ?? null,
        secondCardId: secondCard?.cardId ?? null,
        secondCardNumber: secondCard?.cardNumber ?? null,
      }).unwrap();
      toast.success('Handover confirmed');
      setSelected(null);
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to confirm handover');
    }
  };

  return (
    <ListPage
      title="Rider Current Deliveries"
      description="Current dispatched parcels assigned to you. Confirm signature on handover."
      aboveTable={
        <SummaryStrip
          items={[
            {
              label: 'Expected Delivery Fee',
              value: formatGhs(data?.totals.expectedDeliveryFeePsw),
            },
            { label: 'Expected To Be Paid', value: formatGhs(data?.totals.expectedToBePaidPsw) },
          ]}
        />
      }
    >
      <RiderCurrentTable
        rows={data?.rows ?? NO_ROWS}
        loading={isLoading}
        refreshing={isFetching && !isLoading}
        error={error ? 'Your current deliveries could not be loaded.' : null}
        onRetry={() => void refetch()}
        isReturning={isReturning}
        pendingParcelIds={changeRequest.pendingParcelIds}
        onOpenDeliveryDetails={openDeliveryDetails}
        onRequestChange={(row) =>
          changeRequest.open({
            parcelId: row.parcelId,
            bookingCode: row.bookingCode,
            currentDropoffAddress: row.dropoffAddress,
            currentChargePsw: row.deliveryFeePsw,
          })
        }
        onReturn={handleReturn}
      />

      <DeliveryChangeRequestDialog
        target={changeRequest.selected}
        isSubmitting={changeRequest.isSubmitting}
        onClose={changeRequest.close}
        onSubmit={changeRequest.submit}
      />

      <DeliveryHandoverDialog
        selected={selected}
        onSignatureImageChange={(image) => setSignature({ image, token: otp.token })}
        handoverTarget={handoverTarget}
        onHandoverTargetChange={(target) => {
          setHandoverTarget(target);
          setSignature(undefined);
          otp.reset();
        }}
        otp={otp}
        mainCardMode={mainCardMode}
        onMainCardModeChange={setMainCardMode}
        mainExistingCardRecordId={mainExistingCardRecordId}
        onMainExistingCardRecordIdChange={setMainExistingCardRecordId}
        mainNewCardTypeId={mainNewCardTypeId}
        onMainNewCardTypeIdChange={setMainNewCardTypeId}
        mainNewCardNumber={mainNewCardNumber}
        onMainNewCardNumberChange={setMainNewCardNumber}
        secondCardMode={secondCardMode}
        onSecondCardModeChange={setSecondCardMode}
        secondExistingCardRecordId={secondExistingCardRecordId}
        onSecondExistingCardRecordIdChange={setSecondExistingCardRecordId}
        secondNewCardTypeId={secondNewCardTypeId}
        onSecondNewCardTypeIdChange={setSecondNewCardTypeId}
        secondNewCardNumber={secondNewCardNumber}
        onSecondNewCardNumberChange={setSecondNewCardNumber}
        cardOptions={cardOptions}
        mainReceiverCards={mainReceiverCards}
        secondReceiverCards={secondReceiverCards}
        isConfirming={isConfirming}
        isUploadingSignature={isUploadingSignature}
        onClose={() => setSelected(null)}
        onConfirm={onConfirm}
      />
    </ListPage>
  );
}

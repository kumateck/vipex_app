import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  isOptionalTenDigitPhone,
  isTenDigitPhone,
  normalizePhoneDigits,
  phoneLengthMessage,
} from '@/lib/phone';
import { useUpdateCustomerMutation } from '@/features/customers/api';
import { useListLocationOptionsQuery } from '@/features/locations/api/locations.api';
import { useAuthStore } from '@/stores/auth-store';
import { type ProcessedParcel, useUpdateParcelMutation } from '../../api/parcel.api';

type BranchOption = { id: string; name: string };

/** Validates the four telephones; returns an error message or the normalised values. */
function readPhones(input: {
  sender: string;
  sender2: string;
  receiver: string;
  receiver2: string;
}) {
  const sender = normalizePhoneDigits(input.sender);
  const sender2 = normalizePhoneDigits(input.sender2);
  const receiver = normalizePhoneDigits(input.receiver);
  const receiver2 = normalizePhoneDigits(input.receiver2);
  if (!sender) return { error: 'Sender telephone is required' };
  if (!isTenDigitPhone(sender)) return { error: phoneLengthMessage('Sender telephone') };
  if (!isOptionalTenDigitPhone(sender2)) return { error: phoneLengthMessage('Sender telephone 2') };
  if (!receiver) return { error: 'Receiver telephone is required' };
  if (!isTenDigitPhone(receiver)) return { error: phoneLengthMessage('Receiver telephone') };
  if (!isOptionalTenDigitPhone(receiver2)) {
    return { error: phoneLengthMessage('Receiver telephone 2') };
  }
  return { sender, sender2, receiver, receiver2 };
}

/** Edit dialog state for a processed parcel: route locations and sender/receiver telephones. */
export function useProcessedParcelEdit(args: {
  companyId: string | null;
  appliedSourceId: string | null;
  agencyBranchOptions: BranchOption[];
  onSaved: () => unknown;
}) {
  const { companyId, appliedSourceId, agencyBranchOptions, onSaved } = args;
  const userLocationId = useAuthStore(
    (state) => state.user?.location?.id ?? state.user?.locationId ?? null,
  );
  const [editingParcel, setEditingParcel] = useState<ProcessedParcel | null>(null);
  const [destinationId, setDestinationId] = useState('');
  const [sourceLocationId, setSourceLocationId] = useState('');
  const [pickupLocationId, setPickupLocationId] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [senderPhone2, setSenderPhone2] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [receiverPhone2, setReceiverPhone2] = useState('');
  const [updateParcel, { isLoading: isUpdatingParcel }] = useUpdateParcelMutation();
  const [updateCustomer, { isLoading: isUpdatingCustomer }] = useUpdateCustomerMutation();

  const { data: destinationLocations = [] } = useListLocationOptionsQuery(
    { companyId, branchId: destinationId || null },
    { skip: !companyId || !destinationId },
  );
  const { data: sourceLocationOptions = [] } = useListLocationOptionsQuery(
    { companyId, branchId: appliedSourceId },
    { skip: !companyId || !appliedSourceId },
  );

  const start = useCallback(
    (parcel: ProcessedParcel) => {
      setEditingParcel(parcel);
      setDestinationId(parcel.destinationId);
      setSourceLocationId(parcel.sourceLocationId ?? userLocationId ?? '');
      setPickupLocationId(parcel.pickupLocationId ?? '');
      setSenderPhone(parcel.senderPhone ?? '');
      setSenderPhone2(parcel.senderPhone2 ?? '');
      setReceiverPhone(parcel.receiverPhone ?? '');
      setReceiverPhone2(parcel.receiverPhone2 ?? '');
    },
    [userLocationId],
  );

  const locationOptions = useMemo(() => {
    if (!editingParcel) return [];
    if (destinationLocations.length) return destinationLocations;
    if (editingParcel.pickupLocationId && editingParcel.pickupLocationName) {
      return [
        {
          id: editingParcel.pickupLocationId,
          name: editingParcel.pickupLocationName,
          branchId: destinationId || editingParcel.destinationId,
        },
      ];
    }
    return [];
  }, [destinationId, destinationLocations, editingParcel]);

  const destinationOptions = useMemo(
    () =>
      agencyBranchOptions.filter(
        (branch) =>
          !appliedSourceId || branch.id !== appliedSourceId || branch.id === destinationId,
      ),
    [agencyBranchOptions, appliedSourceId, destinationId],
  );

  const save = async () => {
    if (!editingParcel) return;
    const phones = readPhones({
      sender: senderPhone,
      sender2: senderPhone2,
      receiver: receiverPhone,
      receiver2: receiverPhone2,
    });
    if ('error' in phones) {
      toast.error(phones.error);
      return;
    }
    try {
      await Promise.all([
        updateParcel({
          id: editingParcel.id,
          destinationId,
          sourceLocationId: sourceLocationId || null,
          pickupLocationId: pickupLocationId || null,
        }).unwrap(),
        updateCustomer({
          id: editingParcel.senderId,
          telephone: phones.sender,
          telephone2: phones.sender2 || null,
        }).unwrap(),
        updateCustomer({
          id: editingParcel.receiverId,
          telephone: phones.receiver,
          telephone2: phones.receiver2 || null,
        }).unwrap(),
      ]);
      toast.success('Parcel and customer phones updated');
      setEditingParcel(null);
      await onSaved();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to update parcel details');
    }
  };

  return {
    start,
    dialogProps: {
      open: Boolean(editingParcel),
      editSourceLocationId: sourceLocationId,
      onEditSourceLocationIdChange: setSourceLocationId,
      sourceLocationOptions,
      editDestinationId: destinationId,
      onEditDestinationIdChange: (value: string) => {
        setDestinationId(value);
        setPickupLocationId('');
      },
      editDestinationOptions: destinationOptions,
      editPickupLocationId: pickupLocationId,
      onEditPickupLocationIdChange: setPickupLocationId,
      editLocationOptions: locationOptions,
      editSenderPhone: senderPhone,
      onEditSenderPhoneChange: setSenderPhone,
      editSenderPhone2: senderPhone2,
      onEditSenderPhone2Change: setSenderPhone2,
      editReceiverPhone: receiverPhone,
      onEditReceiverPhoneChange: setReceiverPhone,
      editReceiverPhone2: receiverPhone2,
      onEditReceiverPhone2Change: setReceiverPhone2,
      isSaving: isUpdatingParcel || isUpdatingCustomer,
      onClose: () => setEditingParcel(null),
      onSave: save,
    },
  };
}

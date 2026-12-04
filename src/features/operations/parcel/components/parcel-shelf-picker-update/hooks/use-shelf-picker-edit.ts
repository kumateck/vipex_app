import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { isOptionalTenDigitPhone, normalizePhoneDigits, phoneLengthMessage } from '@/lib/phone';
import { buildParcelInformationEdit } from '@/shared/shipments/parcel-information-edit';
import { useEditParcelInformationMutation } from '../../../services';
import type { ParcelRow } from '../shelf-picker-update-types';

export function useShelfPickerEdit(refresh: () => unknown) {
  const [editingParcel, setEditingParcel] = useState<ParcelRow | null>(null);
  const [editParcelDetails, setEditParcelDetails] = useState('');
  const [editReceiverName, setEditReceiverName] = useState('');
  const [editReceiverPhone, setEditReceiverPhone] = useState('');
  const [editInformation, { isLoading: isSaving }] = useEditParcelInformationMutation();

  const openEditDialog = useCallback((parcel: ParcelRow) => {
    setEditingParcel(parcel);
    setEditParcelDetails(parcel.parcelDetails ?? '');
    setEditReceiverName(parcel.receiverName ?? '');
    setEditReceiverPhone(parcel.receiverPhone ?? '');
  }, []);

  const handleSaveEdit = useCallback(async () => {
    if (!editingParcel) return;

    const nextParcelDetails = editParcelDetails.trim();
    const nextReceiverName = editReceiverName.trim();
    const nextReceiverPhone = normalizePhoneDigits(editReceiverPhone);

    if (nextParcelDetails.length === 0) {
      toast.error('Parcel details is required');
      return;
    }
    if (nextReceiverName.length === 0) {
      toast.error('Receiver name is required');
      return;
    }
    if (!isOptionalTenDigitPhone(nextReceiverPhone)) {
      toast.error(phoneLengthMessage('Receiver telephone'));
      return;
    }

    const patch = buildParcelInformationEdit(editingParcel, {
      parcelDetails: nextParcelDetails,
      receiverName: nextReceiverName,
      receiverPhone: nextReceiverPhone,
    });
    if (!patch) {
      toast.message('No changes to save');
      setEditingParcel(null);
      return;
    }
    await editInformation(patch).unwrap();
    toast.success('Parcel updated');
    setEditingParcel(null);
    await refresh();
  }, [
    editParcelDetails,
    editReceiverName,
    editReceiverPhone,
    editingParcel,
    refresh,
    editInformation,
  ]);

  return {
    editingParcel,
    setEditingParcel,
    editParcelDetails,
    setEditParcelDetails,
    editReceiverName,
    setEditReceiverName,
    editReceiverPhone,
    setEditReceiverPhone,
    isSaving,
    openEditDialog,
    handleSaveEdit,
  };
}

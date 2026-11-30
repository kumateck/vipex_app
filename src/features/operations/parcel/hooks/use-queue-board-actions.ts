import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useAuthStore } from '@/stores/auth-store';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { PickupQueueCard } from '../api/parcel.api';
import {
  useSetPickupQueueHoldMutation,
  useUpdateQueueShelfPickerMutation,
} from '../api/queue-parcel-actions.api';
import { useListShelfPickerStaffQuery } from '../components/parcel-shelf-picker-update/services';

export function useQueueBoardActions(card: PickupQueueCard, refresh: () => void) {
  const user = useAuthStore((state) => state.user);
  const permissions = user?.permissions ?? [];
  const [mode, setMode] = useState<'hold' | 'shelf' | null>(null);
  const [comment, setComment] = useState('');
  const [staffId, setStaffId] = useState('');
  const { currentData: staff = [] } = useListShelfPickerStaffQuery(
    {
      branchId: user?.branch?.id ?? '',
      companyId: user?.company?.id ?? '',
      userId: user?.id ?? '',
    },
    { skip: mode !== 'shelf' },
  );
  const [hold, { isLoading: holding }] = useSetPickupQueueHoldMutation();
  const [assign, { isLoading: assigning }] = useUpdateQueueShelfPickerMutation();
  const run = async (command: () => Promise<unknown>, message: string) => {
    try {
      await command();
      toast.success(message);
      setMode(null);
      refresh();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not update this ticket'));
    }
  };
  return {
    canHold: permissions.includes(PermissionKeys.CanCreatePickupQueue),
    canAssign: permissions.includes(PermissionKeys.CanUpdateParcelShelfPicker),
    mode,
    setMode,
    comment,
    setComment,
    staff,
    staffId,
    setStaffId,
    busy: holding || assigning,
    updateHold: (next: string | null) =>
      run(
        () => hold({ id: card.id, comment: next }).unwrap(),
        next ? 'Ticket on hold' : 'Ticket resumed',
      ),
    updateShelfPicker: () =>
      run(() => assign({ id: card.parcelId, userId: staffId }).unwrap(), 'Shelf picker updated'),
  };
}

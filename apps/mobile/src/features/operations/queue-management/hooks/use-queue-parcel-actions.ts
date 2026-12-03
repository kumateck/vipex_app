import { useRef, useState } from 'react';
import { useAuth } from '@mobile/providers/auth-provider';
import { notifyError, notifySuccess } from '@mobile/lib/notify';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { PermissionKeys } from '@/shared/permissions/constants';
import {
  listShelfPickers,
  lookupSecondReceiver,
  saveSecondReceiver,
  updateQueueHold,
  updateShelfPicker,
} from '../services/queue-parcel-actions';

type Mode = 'shelf' | 'receiver' | 'hold';

export function useQueueParcelActions(
  parcelId: string,
  onSaved: () => void,
  queueId?: string,
  expectedPickerStaffId?: string | null,
) {
  const { session, withAuth } = useAuth();
  const permissions = session.user?.permissions ?? [];
  const expectedAtOpen = useRef<string | null | undefined>(undefined);
  const [mode, setMode] = useState<Mode | null>(null);
  const [busy, setBusy] = useState(false);
  const [staff, setStaff] = useState<Array<{ id: string; fullname: string }>>([]);
  const [staffId, setStaffId] = useState('');
  const [telephone, setTelephone] = useState('');
  const [name, setName] = useState('');
  const [comment, setComment] = useState('');
  const [lookupComplete, setLookupComplete] = useState(false);

  const run = async (action: () => Promise<unknown>, success?: string) => {
    setBusy(true);
    try {
      await action();
      if (success) {
        notifySuccess(success);
        setMode(null);
        onSaved();
      }
    } catch (error) {
      notifyError('Could not update parcel', getMobileErrorMessage(error, 'Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return {
    canAssign: permissions.includes(PermissionKeys.CanUpdateParcelShelfPicker),
    canSetReceiver: permissions.includes(PermissionKeys.CanManageParcelSecondReceiver),
    canHold: Boolean(queueId) && permissions.includes(PermissionKeys.CanCreatePickupQueue),
    mode,
    busy,
    staff,
    staffId,
    setStaffId,
    telephone,
    name,
    setName,
    comment,
    setComment,
    lookupComplete,
    close: () => setMode(null),
    changePhone: (value: string) => {
      setTelephone(value.replace(/\D/g, '').slice(0, 10));
      setName('');
      setLookupComplete(false);
    },
    open: (next: Mode) => {
      setMode(next);
      if (next === 'shelf') {
        expectedAtOpen.current = expectedPickerStaffId;
        setStaffId(expectedPickerStaffId ?? '');
        void run(async () => setStaff(await withAuth(listShelfPickers)));
      }
    },
    lookup: () =>
      run(async () => {
        const found = await withAuth((token) => lookupSecondReceiver(token, parcelId, telephone));
        setName(found.fullname ?? '');
        setLookupComplete(true);
      }),
    assign: () =>
      run(
        () =>
          withAuth((token) => updateShelfPicker(token, parcelId, staffId, expectedAtOpen.current)),
        'Shelf picker updated',
      ),
    saveReceiver: () =>
      run(
        () => withAuth((token) => saveSecondReceiver(token, parcelId, telephone, name.trim())),
        'Second receiver saved',
      ),
    setHold: (value: string | null) => {
      if (queueId)
        return run(
          () => withAuth((token) => updateQueueHold(token, queueId, value)),
          value ? 'Ticket on hold' : 'Ticket resumed',
        );
    },
  };
}

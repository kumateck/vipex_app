import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { useCallback, useState } from 'react';
import { hapticError, hapticSuccess } from '@mobile/lib/haptics';
import { notifyError, notifySuccess } from '@mobile/lib/notify';
import { useAuth } from '@mobile/providers/auth-provider';
import { submitRiderDeliveryChange } from '../services';
import type {
  RiderDeliveryChangeInput,
  RiderDeliveryChangeTarget,
} from '../types/delivery-change-request.types';

export function useRiderDeliveryChangeRequests(
  onChanged: () => void | Promise<void>,
  canManage: boolean,
) {
  const { withAuth } = useAuth();
  const [target, setTarget] = useState<RiderDeliveryChangeTarget | null>(null);
  const [isSubmittingChange, setIsSubmittingChange] = useState(false);

  const submitChangeRequest = useCallback(
    async (input: RiderDeliveryChangeInput) => {
      if (!target) return false;
      if (!canManage) {
        notifyError('Permission denied', 'You do not have permission to request delivery changes.');
        return false;
      }
      setIsSubmittingChange(true);
      try {
        await withAuth((token) => submitRiderDeliveryChange(token, target.parcelId, input));
        notifySuccess('Address and delivery fee change sent for review.');
        void hapticSuccess();
        setTarget(null);
        await onChanged();
        return true;
      } catch (error) {
        notifyError(
          'Request failed',
          getMobileErrorMessage(error, '') || 'Could not send the delivery change request.',
        );
        void hapticError();
        return false;
      } finally {
        setIsSubmittingChange(false);
      }
    },
    [canManage, onChanged, target, withAuth],
  );

  return {
    changeRequestTarget: target,
    openChangeRequest: setTarget,
    closeChangeRequest: () => setTarget(null),
    submitChangeRequest,
    isSubmittingChange,
  };
}

import { useEffect, useMemo } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { CashierType, UserType } from '@/db/schemas/enums';
import { useGetCurrentActiveSessionQuery } from '@/features/cashiers/api/cashiers.api';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useAuthStore } from '@/stores/auth-store';
import type { ParcelBookingFormValues } from './parcel-form.types';

type UseParcelCreatePrintPreferenceArgs = {
  form: UseFormReturn<ParcelBookingFormValues>;
  setPrintAfterSubmit: (value: boolean) => void;
};

export function useParcelCreatePrintPreference({
  form,
  setPrintAfterSubmit,
}: UseParcelCreatePrintPreferenceArgs) {
  const user = useAuthStore((state) => state.user);
  const parcels = useWatch({ control: form.control, name: 'parcels' });
  const isCashierUser =
    user?.userType === UserType.CASHIER ||
    (user?.cashierType !== null && user?.cashierType !== undefined);
  const { data: activeSession } = useGetCurrentActiveSessionQuery(undefined, {
    skip: !isCashierUser,
  });

  const canCollectSenderPayments = useMemo(() => {
    const cashierType = user?.cashierType;
    const canCollect = (user?.permissions ?? []).includes(PermissionKeys.CanCreateSenderPayments);
    return canCollect && (cashierType === CashierType.SENDING || cashierType === CashierType.FULL);
  }, [user?.cashierType, user?.permissions]);

  const hasPrintableParcel = useMemo(() => (parcels ?? []).length > 0, [parcels]);

  const canPrintAfterSubmit = canCollectSenderPayments && hasPrintableParcel && !!activeSession;

  // Tick the box when printing becomes available and untick it when it is not. It reacts only to
  // availability, so a cashier who unticks it keeps that choice for later bookings on this page.
  useEffect(() => {
    setPrintAfterSubmit(canPrintAfterSubmit);
  }, [canPrintAfterSubmit, setPrintAfterSubmit]);

  return { canCollectSenderPayments, hasPrintableParcel, canPrintAfterSubmit };
}

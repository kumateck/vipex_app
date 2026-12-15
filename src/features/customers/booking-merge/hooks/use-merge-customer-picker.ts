import { useState } from 'react';
import { limitPhoneDigits } from '@/lib/phone';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useLazyFindBookingMergeCustomersQuery } from '../services';
import type { MergeCustomer } from '../types';

export function useMergeCustomerPicker(customerType: number) {
  const [telephone, setTelephone] = useState('');
  const [customer, setCustomer] = useState<MergeCustomer | null>(null);
  const [lookup, state] = useLazyFindBookingMergeCustomersQuery();
  const current = state.originalArgs === telephone;
  const rows = current
    ? state.currentData?.filter((row) => row.customerType === customerType)
    : undefined;

  return {
    telephone,
    customer,
    rows,
    searching: current && state.isFetching,
    error:
      current && state.error ? getErrorMessage(state.error, 'Could not find the customer') : '',
    select: setCustomer,
    changeTelephone: (value: string) => {
      setTelephone(limitPhoneDigits(value));
      setCustomer(null);
      state.reset();
    },
    search: () => {
      setCustomer(null);
      void lookup(telephone, false);
    },
  };
}

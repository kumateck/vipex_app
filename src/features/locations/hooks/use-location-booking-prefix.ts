import { useEffect, useState } from 'react';
import { useWatch, type Control } from 'react-hook-form';
import { useSuggestLocationBookingPrefixQuery } from '../api/locations.api';
import type { LocationFormValues } from '../types/location-form.types';
import type { Location } from '../types/location.types';

export function useLocationBookingPrefix(
  control: Control<LocationFormValues>,
  location?: Partial<Location>,
) {
  const [name, selectedBranch, enteredCode] = useWatch({
    control,
    name: ['name', 'branchId', 'locationCode'],
  });
  const branchId = selectedBranch || location?.branchId;
  const currentPrefix = location?.bookingPrefix;
  const migrating = Boolean(
    currentPrefix && location?.branchCode && currentPrefix[0] !== location.branchCode,
  );
  const locked = Boolean(location?.bookingPrefixIssued && !migrating);
  const inputName = (name ?? '').trim();
  const code = (enteredCode ?? '').trim().toUpperCase();
  const [query, setQuery] = useState({ branchId, name: inputName, code });
  useEffect(() => {
    const timer = setTimeout(() => setQuery({ branchId, name: inputName, code }), 250);
    return () => clearTimeout(timer);
  }, [branchId, code, inputName]);
  const { currentData, isError, isFetching } = useSuggestLocationBookingPrefixQuery(
    {
      branchId: query.branchId ?? '',
      name: query.name,
      code: query.code.length === 2 ? query.code : undefined,
    },
    { skip: !query.branchId || !query.name || locked },
  );
  const fresh = query.branchId === branchId && query.name === inputName && query.code === code;
  return {
    currentPrefix,
    migrating,
    locked,
    code,
    suggestion: fresh ? currentData : undefined,
    suggestionFailed: fresh && isError,
    awaitingSuggestion: Boolean(branchId && inputName && (!fresh || isFetching)),
  };
}

import { useRef, useState } from 'react';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useMergeBookingCustomersMutation } from '../services';
import type { MergeCustomer } from '../types';

export function useBookingMerge(source: MergeCustomer | null, target: MergeCustomer | null) {
  const [primaryChoice, setPrimaryChoice] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [merge, state] = useMergeBookingCustomersMutation();
  const submitting = useRef(false);
  const sourcePhones = [source?.telephone, source?.telephone2].filter(
    (phone): phone is string => !!phone,
  );
  const targetPhones = [target?.telephone, target?.telephone2].filter(
    (phone): phone is string => !!phone,
  );
  const options = [...new Set([...sourcePhones, ...targetPhones])];
  const validPhones =
    sourcePhones.length > 0 &&
    targetPhones.length > 0 &&
    options.length === 2 &&
    options.every((phone) => /^\d{10}$/.test(phone));
  const existingMerge = Boolean(source?.bookingMergedIntoId || target?.bookingTelephone);
  const primary = options.includes(primaryChoice) ? primaryChoice : '';
  const secondary = primary ? (options.find((phone) => phone !== primary) ?? '') : '';
  const canSave =
    !!source &&
    !!target &&
    validPhones &&
    !existingMerge &&
    !!primary &&
    reason.trim().length >= 5 &&
    !state.isLoading;

  return {
    options,
    primary,
    secondary,
    setPrimaryChoice,
    reason,
    setReason,
    error,
    canSave,
    issue: existingMerge
      ? 'One of these profiles already has a booking merge.'
      : validPhones
        ? ''
        : 'Both profiles must have a phone and together must have exactly two distinct ten-digit numbers.',
    saving: state.isLoading,
    result: state.data,
    reset: () => {
      setPrimaryChoice('');
      setReason('');
      setError('');
      state.reset();
    },
    save: async () => {
      if (!canSave || submitting.current) return;
      submitting.current = true;
      setError('');
      try {
        await merge({
          sourceId: source.id,
          targetId: target.id,
          sourceVersion: source.version,
          targetVersion: target.version,
          telephone: primary,
          telephone2: secondary,
          reason: reason.trim(),
        }).unwrap();
      } catch (failure) {
        setError(getErrorMessage(failure, 'Could not merge these customers'));
      } finally {
        submitting.current = false;
      }
    },
  };
}

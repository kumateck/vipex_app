import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';
import { useAuth } from '@mobile/providers/auth-provider';
import { notifyError, notifySuccess, notifyWarning } from '@mobile/lib/notify';
import type { ParcelSearchRow } from '@mobile/types/parcels';
import {
  listAssignedCallParcels,
  resendArrivalSms,
  saveBulkCallOutcome,
  saveCallOutcome,
} from '../services';
import {
  canChangeCallDisposition,
  type ArrivalAction,
  type CallResult,
  MAX_BULK_CALLS,
} from '@/shared/shipments/call-center-attempt';
import type { ContactOutcome } from '../types';
import { getDialUrl, normalizePhone, validateSecondReceiver } from '../utils';

export function useAssignedCallOutcomes(enabled: boolean) {
  const { withAuth } = useAuth();
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [parcels, setParcels] = useState<ParcelSearchRow[]>([]);
  const [selected, setSelected] = useState<ParcelSearchRow | null>(null);
  const [outcome, setOutcome] = useState<ContactOutcome | null>(null);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [bulkRows, setBulkRows] = useState<ParcelSearchRow[]>([]);
  const [confirmedSimilar, setConfirmedSimilar] = useState(false);
  const [callResult, setCallResult] = useState<CallResult | null>(null);
  const [responseNote, setResponseNote] = useState('');
  const [arrivalAction, setArrivalAction] = useState<ArrivalAction | null>(null);
  const [includeSavedOutcomes, setIncludeSavedOutcomes] = useState(false);
  const [useSecondReceiver, setUseSecondReceiver] = useState(false);
  const [secondReceiverName, setSecondReceiverName] = useState('');
  const [secondReceiverPhone, setSecondReceiverPhone] = useState('');
  const [sendSms, setSendSms] = useState(false);
  const [sendEmail, setSendEmail] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const queueRequest = useRef(0);
  const canSetDisposition = selected !== null && canChangeCallDisposition(selected.status);
  const mixedRouting = bulkRows.some(
    (parcel) => canChangeCallDisposition(parcel.status) !== canSetDisposition,
  );
  const formComplete =
    callResult === 'picked'
      ? Boolean(responseNote.trim() && outcome)
      : Boolean(callResult && arrivalAction);

  const canSave = formComplete && (!bulkRows.length || (confirmedSimilar && !mixedRouting));

  const load = useCallback(async () => {
    if (!enabled) return;
    const request = ++queueRequest.current;
    setLoading(true);
    try {
      const result = await withAuth((token) =>
        listAssignedCallParcels(token, submittedSearch, includeSavedOutcomes),
      );
      if (request === queueRequest.current) setParcels(result.data);
    } catch (error) {
      if (request === queueRequest.current) {
        notifyError('Assigned calls unavailable', getMobileErrorMessage(error, '') || 'Try again.');
      }
    } finally {
      if (request === queueRequest.current) setLoading(false);
    }
  }, [enabled, submittedSearch, includeSavedOutcomes, withAuth]);

  useEffect(() => {
    void load();
    return () => {
      queueRequest.current += 1;
    };
  }, [load]);

  const openOutcome = useCallback((parcel: ParcelSearchRow) => {
    setSelected(parcel);
    setBulkRows([]);
    setConfirmedSimilar(false);
    setOutcome(null);
    setCallResult(null);
    setResponseNote('');
    setArrivalAction(null);
    setUseSecondReceiver(false);
    setSecondReceiverName('');
    setSecondReceiverPhone('');
    setSendSms(false);
    setSendEmail(false);
  }, []);

  function toggleSelection(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else if (next.size < MAX_BULK_CALLS) next.add(id);
      return next;
    });
  }

  function openBulk() {
    const entries = parcels.filter(
      (parcel) => selectedIds.has(parcel.id) && !parcel.callCenterCalledAt,
    );
    if (!entries.length) return;
    openOutcome(entries[0]!);
    setBulkRows(entries);
  }

  const closeOutcome = useCallback(() => {
    if (!pending.current) setSelected(null);
  }, []);

  const callPhone = useCallback(async (phone: string | null | undefined) => {
    const dialUrl = phone ? getDialUrl(phone) : null;
    if (!dialUrl) return;
    try {
      await Linking.openURL(dialUrl);
    } catch (error) {
      notifyError('Call could not start', getMobileErrorMessage(error, '') || 'Try again.');
    }
  }, []);

  const callReceiver = useCallback(
    () => callPhone(selected?.receiverPhone),
    [callPhone, selected?.receiverPhone],
  );

  async function saveOutcome() {
    if (!selected || !callResult || !canSave || pending.current) return;
    const disposition = callResult === 'picked' ? (outcome ?? undefined) : undefined;
    const useAlternate = !bulkRows.length && disposition === 'pickup' && useSecondReceiver;
    const validation = validateSecondReceiver(
      useAlternate,
      secondReceiverName,
      secondReceiverPhone,
    );
    if (validation) return notifyError('Check second receiver', validation);

    pending.current = true;
    setSaving(true);
    try {
      const call = {
        callResult,
        arrivalAction: callResult === 'picked' ? undefined : (arrivalAction ?? undefined),
        responseNote: callResult === 'picked' ? responseNote.trim() : undefined,
        outcome: disposition,
        sendSms: callResult === 'picked' && canSetDisposition && sendSms,
        sendEmail: callResult === 'picked' && canSetDisposition && sendEmail,
      };
      if (bulkRows.length) {
        const result = await withAuth((token) =>
          saveBulkCallOutcome(token, {
            ...call,
            confirmedSimilar: true,
            parcels: bulkRows.map((parcel) => ({
              parcelId: parcel.id,
              expectedAttemptId: parcel.callCenterAttempt?.id,
            })),
          }),
        );
        const { sentCount, failedCount, skippedCount } = result.notifications;
        const details = `Notifications sent: ${sentCount}. Failed: ${failedCount}. Skipped: ${skippedCount}.`;
        if (failedCount || skippedCount)
          notifyWarning(details, `${result.updatedCount} calls saved`);
        else
          notifySuccess(
            sentCount ? details : 'Outcomes recorded.',
            `${result.updatedCount} calls saved`,
          );
      } else {
        const result = await withAuth((token) =>
          saveCallOutcome(token, {
            ...call,
            parcelId: selected.id,
            expectedAttemptId: selected.callCenterAttempt?.id,
            existingSecondReceiverId: selected.secondReceiverId ?? null,
            secondReceiver: useAlternate
              ? {
                  fullname: secondReceiverName.trim(),
                  telephone: normalizePhone(secondReceiverPhone),
                }
              : null,
          }),
        );
        if (result.failedCount)
          notifyWarning(
            result.failures?.[0]?.message ?? 'Check Notification Hub.',
            'Call saved. Notification failed',
          );
        else
          notifySuccess(
            result.sentCount ? `Notifications sent: ${result.sentCount}.` : 'Outcome recorded.',
            'Call saved',
          );
      }
      setSelected(null);
      setSelectedIds(new Set());
      await load();
    } catch (error) {
      notifyError('Call not saved', getMobileErrorMessage(error, '') || 'Try again.');
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  async function sendArrivalAgain(parcel: ParcelSearchRow) {
    const attemptId = parcel.callCenterAttempt?.id;
    if (!attemptId || pending.current) return;
    pending.current = true;
    setSaving(true);
    try {
      const result = await withAuth((token) => resendArrivalSms(token, parcel.id, attemptId));
      if (result.sentCount > 0) {
        notifySuccess('The SMS provider accepted the message.', 'Arrival SMS sent');
      } else {
        notifyWarning(
          result.failures?.[0]?.message ?? 'Check the receiver’s telephone and SMS settings.',
          'Arrival SMS failed',
        );
      }
    } catch (error) {
      notifyError('Arrival SMS failed', getMobileErrorMessage(error, '') || 'Try again.');
    } finally {
      pending.current = false;
      setSaving(false);
      await load();
    }
  }

  const submitSearch = useCallback(() => {
    setSelectedIds(new Set());
    const next = search.trim();
    if (next === submittedSearch) void load();
    else setSubmittedSearch(next);
  }, [load, search, submittedSearch]);

  return {
    search,
    setSearch,
    parcels,
    selectedIds,
    toggleSelection,
    openBulk,
    bulkRows,
    confirmedSimilar,
    setConfirmedSimilar,
    mixedRouting,
    selected,
    outcome,
    setOutcome,
    callResult,
    setCallResult,
    responseNote,
    setResponseNote,
    arrivalAction,
    setArrivalAction,
    canSave,
    canSetDisposition,
    includeSavedOutcomes,
    setIncludeSavedOutcomes,
    useSecondReceiver,
    setUseSecondReceiver,
    secondReceiverName,
    setSecondReceiverName,
    secondReceiverPhone,
    setSecondReceiverPhone: (value: string) => setSecondReceiverPhone(normalizePhone(value)),
    sendSms,
    setSendSms,
    sendEmail,
    setSendEmail,
    loading,
    saving,
    openOutcome,
    closeOutcome,
    callReceiver,
    callPhone,
    saveOutcome,
    sendArrivalAgain,
    submitSearch,
  };
}

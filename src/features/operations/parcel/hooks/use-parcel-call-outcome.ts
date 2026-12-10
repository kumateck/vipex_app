import type { ParcelCallNotificationSummary } from '@/shared/notification-hub';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { isTenDigitPhone, normalizePhoneDigits, phoneLengthMessage } from '@/lib/phone';
import {
  canChangeCallDisposition,
  type ArrivalAction,
  type CallDisposition,
  type CallResult,
} from '@/shared/shipments/call-center-attempt';
import { useResolveSecondReceiverMutation } from '@/features/customers/api';
import {
  type ParcelSearchRow,
  useRecordCallCenterContactMutation,
  useSaveBulkCallOutcomeMutation,
} from '../api/parcel.api';
import { useMainReceiverChange } from '../components/parcel-status/use-main-receiver-change';
import { getCallOutcomeNotificationFeedback } from '../utils';
import { getCallOutcomeSaveBlocker } from '../utils/call-outcome-save-blocker';

export function useParcelCallOutcome(
  refreshQueues: () => Promise<void>,
  onBulkSelectionChange: (ids: ReadonlySet<string>) => void,
) {
  const [selectedParcel, setSelectedParcel] = useState<ParcelSearchRow | null>(null);
  const [bulkRows, setBulkRows] = useState<ParcelSearchRow[]>([]);
  const [confirmedSimilar, setConfirmedSimilar] = useState(false);
  const [callResult, setCallResult] = useState<CallResult | null>(null);
  const [responseNote, setResponseNote] = useState('');
  const [outcome, setOutcome] = useState<CallDisposition | null>(null);
  const [arrivalAction, setArrivalAction] = useState<ArrivalAction | null>(null);
  const [useSecondReceiver, setUseSecondReceiver] = useState(false);
  const [secondReceiverName, setSecondReceiverName] = useState('');
  const [secondReceiverPhone, setSecondReceiverPhone] = useState('');
  const [sendSms, setSendSms] = useState(false);
  const [sendEmail, setSendEmail] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const pending = useRef(false);
  const canSetDisposition =
    selectedParcel !== null && canChangeCallDisposition(selectedParcel.status);
  const isBulk = bulkRows.length > 0;
  const mixedRouting = bulkRows.some(
    (parcel) => canChangeCallDisposition(parcel.status) !== canSetDisposition,
  );
  const changeReceiver = callResult === 'picked' && canSetDisposition && !isBulk;
  const mainReceiverChange = useMainReceiverChange(changeReceiver);
  const [recordContact] = useRecordCallCenterContactMutation();
  const [resolveSecondReceiver] = useResolveSecondReceiverMutation();
  const [saveBulkOutcome] = useSaveBulkCallOutcomeMutation();

  const saveBlocker = getCallOutcomeSaveBlocker({
    mixedRouting,
    isBulk,
    confirmedSimilar,
    callResult,
    responseNote,
    outcome,
    arrivalAction,
    receiverReady:
      !changeReceiver ||
      (mainReceiverChange.canSave &&
        (!mainReceiverChange.enabled ||
          mainReceiverChange.existing?.id !== selectedParcel?.receiverId)),
  });

  function openCallOutcome(parcel: ParcelSearchRow) {
    setSelectedParcel(parcel);
    setBulkRows([]);
    setConfirmedSimilar(false);
    setCallResult(null);
    setResponseNote('');
    setOutcome(null);
    setArrivalAction(null);
    setUseSecondReceiver(false);
    setSecondReceiverName('');
    setSecondReceiverPhone('');
    setSendSms(false);
    setSendEmail(false);
    mainReceiverChange.reset();
  }

  function openBulk(rows: ParcelSearchRow[]) {
    if (!rows.length) return;
    openCallOutcome(rows[0]!);
    setBulkRows(rows);
  }

  function keepBulkStatus(status: number) {
    if (!mixedRouting || pending.current) return;
    const retainedRows = bulkRows.filter((row) => row.status === status);
    if (!retainedRows.length) return;

    openBulk(retainedRows);
    onBulkSelectionChange(new Set(retainedRows.map((row) => row.id)));
  }

  async function handleSaveOutcome() {
    if (!selectedParcel || !callResult || saveBlocker || pending.current) return;

    const disposition = callResult === 'picked' ? (outcome ?? undefined) : undefined;
    const changeMainReceiver = Boolean(changeReceiver && mainReceiverChange.enabled);
    const setSecondReceiver = disposition === 'pickup' && useSecondReceiver && !changeMainReceiver;
    const name = secondReceiverName.trim();
    const phone = normalizePhoneDigits(secondReceiverPhone);
    if (setSecondReceiver && (!name || !isTenDigitPhone(phone))) {
      toast.error(
        !name
          ? 'Second receiver name is required'
          : phoneLengthMessage('Second receiver telephone'),
      );
      return;
    }

    pending.current = true;
    setIsSaving(true);
    try {
      let secondReceiverId = selectedParcel.secondReceiverId ?? null;
      if (setSecondReceiver) {
        const receiver = await resolveSecondReceiver({ fullname: name, telephone: phone }).unwrap();
        secondReceiverId = receiver.id;
      }

      const call = {
        callResult,
        arrivalAction: callResult === 'picked' ? undefined : (arrivalAction ?? undefined),
        responseNote: callResult === 'picked' ? responseNote.trim() : undefined,
        outcome: disposition,
        sendSms: callResult === 'picked' && canSetDisposition && sendSms,
        sendEmail: callResult === 'picked' && canSetDisposition && sendEmail,
      };
      if (isBulk) {
        const result = await saveBulkOutcome({
          ...call,
          confirmedSimilar: true,
          parcels: bulkRows.map((parcel) => ({
            parcelId: parcel.id,
            expectedAttemptId: parcel.callCenterAttempt?.id,
          })),
        }).unwrap();
        const { sentCount, failedCount, skippedCount } = result.notifications;
        const message = `${result.updatedCount} calls saved`;
        if (failedCount || skippedCount) {
          toast.warning(message, {
            description: `Notifications sent: ${sentCount}. Failed: ${failedCount}. Skipped: ${skippedCount}.`,
          });
        } else {
          toast.success(sentCount ? `${message}. Notifications sent: ${sentCount}.` : message);
        }
      } else {
        const expectedAttemptId = selectedParcel.callCenterAttempt?.id;
        const saved =
          changeMainReceiver && disposition && disposition !== 'keep_current'
            ? await mainReceiverChange.save({
                ...call,
                callResult: 'picked',
                parcelId: selectedParcel.id,
                outcome: disposition,
                expectedAttemptId,
              })
            : await recordContact({
                ...call,
                id: selectedParcel.id,
                expectedAttemptId,
                ...(setSecondReceiver ? { secondReceiverId } : {}),
              }).unwrap();
        if (saved.notification) showNotificationFeedback(saved.notification);
        else toast.success('Call saved');
      }

      setSelectedParcel(null);
      await refreshQueues();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to save call outcome'));
    } finally {
      pending.current = false;
      setIsSaving(false);
    }
  }

  return {
    open: openCallOutcome,
    openBulk,
    isSaving,
    dialogProps: {
      selectedParcel,
      bulkRows,
      confirmedSimilar,
      setConfirmedSimilar,
      mixedRouting,
      onKeepBulkStatus: keepBulkStatus,
      callResult,
      setCallResult,
      responseNote,
      setResponseNote,
      outcome,
      setOutcome,
      arrivalAction,
      setArrivalAction,
      canSetDisposition,
      saveBlocker,
      useSecondReceiver,
      setUseSecondReceiver,
      secondReceiverName,
      setSecondReceiverName,
      secondReceiverPhone,
      setSecondReceiverPhone,
      sendSms,
      setSendSms,
      sendEmail,
      setSendEmail,
      isSaving,
      mainReceiverChange,
      onClose: () => {
        if (!pending.current) setSelectedParcel(null);
      },
      onSave: handleSaveOutcome,
    },
  };
}

function showNotificationFeedback(notification: ParcelCallNotificationSummary) {
  const feedback = getCallOutcomeNotificationFeedback(notification);
  if (feedback.kind === 'warning') {
    toast.warning(feedback.message, {
      description: feedback.description,
      duration: feedback.duration,
    });
  } else {
    toast.success(feedback.message);
  }
}

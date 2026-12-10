import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  useApproveStockCountSessionMutation,
  useGetStockCountSessionQuery,
  useSubmitStockCountSessionMutation,
  useUpdateStockCountSessionLineMutation,
} from '@/features/inventory/api';

/** Count session lines with per-line drafts, plus submit and approve. Rules unchanged. */
export function useStockCountSessionDetail() {
  const { id = '' } = useParams();
  const query = useGetStockCountSessionQuery(id, { skip: !id });
  const { data, refetch } = query;
  const [updateLine, { isLoading: updatingLine }] = useUpdateStockCountSessionLineMutation();
  const [submitSession, { isLoading: submitting }] = useSubmitStockCountSessionMutation();
  const [approveSession, { isLoading: approving }] = useApproveStockCountSessionMutation();
  const [countedDraftByLine, setCountedDraftByLine] = useState<Record<string, string>>({});
  const [reasonDraftByLine, setReasonDraftByLine] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!data?.lines?.length) return;
    setCountedDraftByLine((prev) => {
      const next = { ...prev };
      for (const line of data.lines ?? []) {
        if (next[line.id] === undefined) next[line.id] = line.countedQuantity;
      }
      return next;
    });
    setReasonDraftByLine((prev) => {
      const next = { ...prev };
      for (const line of data.lines ?? []) {
        if (next[line.id] === undefined) next[line.id] = line.varianceReason ?? '';
      }
      return next;
    });
  }, [data?.lines]);

  const onQuickMatch = async (lineId: string, countedQuantity: string) => {
    try {
      await updateLine({
        sessionId: id,
        lineId,
        countedQuantity,
      }).unwrap();
      toast.success('Line updated');
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to update line');
    }
  };

  const onManualUpdate = async (lineId: string, systemQuantity: string) => {
    const nextQty = countedDraftByLine[lineId] ?? '0';
    const parsed = Number(nextQty);
    if (!Number.isInteger(parsed) || parsed < 0) {
      toast.error('Counted quantity must be a non-negative integer');
      return;
    }
    const system = Number(systemQuantity);
    const reason = (reasonDraftByLine[lineId] ?? '').trim();
    if (parsed !== system && !reason) {
      toast.error('Variance reason is required when counted quantity differs from system');
      return;
    }
    try {
      await updateLine({
        sessionId: id,
        lineId,
        countedQuantity: String(parsed),
        varianceReason: reason || undefined,
      }).unwrap();
      toast.success('Line updated');
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to update line');
    }
  };

  const onSubmitSession = async () => {
    try {
      await submitSession({ id }).unwrap();
      toast.success('Session submitted');
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to submit session');
    }
  };

  const onApproveSession = async () => {
    try {
      await approveSession({ id, applyAdjustments: true }).unwrap();
      toast.success('Session approved and reconciled');
      await refetch();
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to approve session');
    }
  };

  const setCountedDraft = (lineId: string, value: string) =>
    setCountedDraftByLine((prev) => ({ ...prev, [lineId]: value }));
  const setReasonDraft = (lineId: string, value: string) =>
    setReasonDraftByLine((prev) => ({ ...prev, [lineId]: value }));

  return {
    query,
    data,
    editable: data?.status === 0,
    updatingLine,
    submitting,
    approving,
    countedDraftByLine,
    reasonDraftByLine,
    setCountedDraft,
    setReasonDraft,
    onQuickMatch,
    onManualUpdate,
    onSubmitSession,
    onApproveSession,
  };
}

export type StockCountSessionDetailState = ReturnType<typeof useStockCountSessionDetail>;
